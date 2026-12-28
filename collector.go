package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"math/rand"
	"sort"
	"strings"
	"sync"
	"time"

	appsv1 "k8s.io/api/apps/v1"
	corev1 "k8s.io/api/core/v1"
	apierrors "k8s.io/apimachinery/pkg/api/errors"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/apimachinery/pkg/util/httpstream"
	"k8s.io/client-go/kubernetes"
	"k8s.io/client-go/kubernetes/scheme"
	"k8s.io/client-go/rest"
	"k8s.io/client-go/tools/remotecommand"
)

// Progress of one trainee. Done only grows: the labs remove containers again, a reached
// milestone stays reached.
type Progress struct {
	User    string          `json:"user"`
	Name    string          `json:"name"`
	Done    map[string]bool `json:"done"`
	Custom  *Custom         `json:"custom,omitempty"`
	Updated time.Time       `json:"updated"`
	Error   string          `json:"error,omitempty"`
}

type store struct {
	mu       sync.RWMutex
	progress map[string]*Progress
	dirty    bool
}

func newStore() *store { return &store{progress: map[string]*Progress{}} }

func (s *store) merge(user string, done []string, errMsg string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	p, ok := s.progress[user]
	if !ok {
		p = &Progress{User: user, Done: map[string]bool{}}
		s.progress[user] = p
	}
	for _, id := range done {
		if !p.Done[id] {
			p.Done[id] = true
			s.dirty = true
		}
	}
	p.Updated = time.Now()
	p.Error = errMsg
}

// setCustom stores the latest choice of the trainee (nil keeps the previous one)
func (s *store) setCustom(user string, c *Custom) {
	if c == nil {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if p, ok := s.progress[user]; ok {
		p.Custom = c
	}
}

func (s *store) setNames(names map[string]string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for u, p := range s.progress {
		p.Name = names[u]
	}
}

func (s *store) get(user string) (Progress, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	p, ok := s.progress[user]
	if !ok {
		return Progress{}, false
	}
	return copyProgress(p), true
}

func (s *store) all() []Progress {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var out []Progress
	for _, p := range s.progress {
		out = append(out, copyProgress(p))
	}
	sort.Slice(out, func(i, j int) bool { return userNumber(out[i].User) < userNumber(out[j].User) })
	return out
}

func copyProgress(p *Progress) Progress {
	c := *p
	c.Done = map[string]bool{}
	if p.Custom != nil {
		cc := *p.Custom
		c.Custom = &cc
	}
	for k, v := range p.Done {
		c.Done[k] = v
	}
	return c
}

type collector struct {
	cfg       *rest.Config
	cs        kubernetes.Interface
	store     *store
	namespace string // namespace of the app (persistence ConfigMap)
}

const progressConfigMap = "viking-progress"

// load restores the persisted milestones after a restart.
func (c *collector) load(ctx context.Context) {
	cm, err := c.cs.CoreV1().ConfigMaps(c.namespace).Get(ctx, progressConfigMap, metav1.GetOptions{})
	if err != nil {
		return
	}
	for user, raw := range cm.Data {
		var done []string
		if json.Unmarshal([]byte(raw), &done) == nil {
			c.store.merge(user, done, "")
		}
	}
	c.store.mu.Lock()
	c.store.dirty = false
	c.store.mu.Unlock()
}

func (c *collector) persist(ctx context.Context) {
	c.store.mu.Lock()
	if !c.store.dirty {
		c.store.mu.Unlock()
		return
	}
	data := map[string]string{}
	for u, p := range c.store.progress {
		var done []string
		for _, ch := range checks {
			if p.Done[ch.ID] {
				done = append(done, ch.ID)
			}
		}
		b, _ := json.Marshal(done)
		data[u] = string(b)
	}
	c.store.dirty = false
	c.store.mu.Unlock()

	cms := c.cs.CoreV1().ConfigMaps(c.namespace)
	cm, err := cms.Get(ctx, progressConfigMap, metav1.GetOptions{})
	if apierrors.IsNotFound(err) {
		_, err = cms.Create(ctx, &corev1.ConfigMap{ObjectMeta: metav1.ObjectMeta{Name: progressConfigMap}, Data: data}, metav1.CreateOptions{})
	} else if err == nil {
		cm.Data = data
		_, err = cms.Update(ctx, cm, metav1.UpdateOptions{})
	}
	if err != nil {
		log.Printf("persisting progress: %v", err)
		c.store.mu.Lock()
		c.store.dirty = true
		c.store.mu.Unlock()
	}
}

func (c *collector) run(ctx context.Context, interval time.Duration, welcomeNamespace string) {
	c.load(ctx)
	for {
		c.collectAll(ctx)
		c.store.setNames(c.displayNames(ctx, welcomeNamespace))
		c.persist(ctx)
		select {
		case <-ctx.Done():
			return
		case <-time.After(interval):
		}
	}
}

// displayNames reads the names the trainees entered on the welcome page.
func (c *collector) displayNames(ctx context.Context, ns string) map[string]string {
	cm, err := c.cs.CoreV1().ConfigMaps(ns).Get(ctx, "trainee-names", metav1.GetOptions{})
	if err != nil || cm.Data == nil {
		return map[string]string{}
	}
	return cm.Data
}

func (c *collector) collectAll(ctx context.Context) {
	pods, err := c.cs.CoreV1().Pods("").List(ctx, metav1.ListOptions{LabelSelector: "app.kubernetes.io/name=webshell"})
	if err != nil {
		log.Printf("listing webshells: %v", err)
		return
	}
	sem := make(chan struct{}, 5)
	var wg sync.WaitGroup
	for _, pod := range pods.Items {
		if pod.Status.Phase != corev1.PodRunning || pod.DeletionTimestamp != nil {
			continue
		}
		pod := pod
		wg.Add(1)
		sem <- struct{}{}
		go func() {
			defer wg.Done()
			defer func() { <-sem }()
			c.collectUser(ctx, pod)
		}()
	}
	wg.Wait()
}

func (c *collector) collectUser(ctx context.Context, pod corev1.Pod) {
	user := pod.Namespace
	ctx, cancel := context.WithTimeout(ctx, 45*time.Second)
	defer cancel()
	var done []string
	var errs []string

	if hasContainer(pod, "dind") {
		facts, err := c.dockerFacts(ctx, pod)
		if err != nil {
			errs = append(errs, "docker: "+err.Error())
		} else {
			done = append(done, evaluateDocker(facts)...)
		}
	}
	facts, err := c.kubeFacts(ctx, user)
	if err != nil {
		errs = append(errs, "kubernetes: "+err.Error())
	} else {
		done = append(done, evaluateKube(facts)...)
	}
	c.store.merge(user, done, strings.Join(errs, "; "))
	if cm, err := c.cs.CoreV1().ConfigMaps(user).Get(ctx, customConfigMap, metav1.GetOptions{}); err == nil {
		c.store.setCustom(user, parseCustom(cm.Data))
	}
}

func hasContainer(pod corev1.Pod, name string) bool {
	for _, c := range pod.Spec.Containers {
		if c.Name == name {
			return true
		}
	}
	return false
}

// dockerScript lists images, containers and volumes of the dind daemon (rootful or rootless).
const dockerScript = `for s in /var/run/docker.sock /run/user/1000/docker.sock; do [ -S "$s" ] && export DOCKER_HOST="unix://$s" && break; done
echo '#images'; docker image ls --format '{{.Repository}}:{{.Tag}}'
echo '#containers'; docker ps -a --format '{{.Names}}	{{.Image}}	{{.Label "com.docker.compose.project"}}'
echo '#volumes'; docker volume ls --format '{{.Name}}'`

func (c *collector) dockerFacts(ctx context.Context, pod corev1.Pod) (dockerFacts, error) {
	out, err := c.exec(ctx, pod.Namespace, pod.Name, "dind", []string{"sh", "-c", dockerScript})
	if err != nil {
		return dockerFacts{}, err
	}
	f := parseDockerOutput(out)
	if hasContainer(pod, "webshell") {
		trivy, err := c.exec(ctx, pod.Namespace, pod.Name, "webshell",
			[]string{"sh", "-c", "ls -d $HOME/.cache/trivy/db 2>/dev/null || true"})
		f.TrivyDB = err == nil && strings.TrimSpace(trivy) != ""
	}
	return f, nil
}

func parseDockerOutput(out string) dockerFacts {
	var f dockerFacts
	section := ""
	for _, line := range strings.Split(out, "\n") {
		line = strings.TrimRight(line, "\r")
		if strings.HasPrefix(line, "#") {
			section = line
			continue
		}
		if strings.TrimSpace(line) == "" {
			continue
		}
		switch section {
		case "#images":
			if !strings.Contains(line, "<none>") {
				f.Images = append(f.Images, line)
			}
		case "#containers":
			parts := strings.SplitN(line, "\t", 3)
			for len(parts) < 3 {
				parts = append(parts, "")
			}
			f.Containers = append(f.Containers, dockerContainer{Name: parts[0], Image: parts[1], ComposeProject: parts[2]})
		case "#volumes":
			f.Volumes = append(f.Volumes, line)
		}
	}
	return f
}

func (c *collector) exec(ctx context.Context, ns, pod, container string, cmd []string) (string, error) {
	req := c.cs.CoreV1().RESTClient().Post().Resource("pods").Namespace(ns).Name(pod).SubResource("exec").
		VersionedParams(&corev1.PodExecOptions{Container: container, Command: cmd, Stdout: true, Stderr: true}, scheme.ParameterCodec)
	ws, err := remotecommand.NewWebSocketExecutor(c.cfg, "GET", req.URL().String())
	if err != nil {
		return "", err
	}
	spdy, err := remotecommand.NewSPDYExecutor(c.cfg, "POST", req.URL())
	if err != nil {
		return "", err
	}
	exec, err := remotecommand.NewFallbackExecutor(ws, spdy, func(err error) bool {
		return httpstream.IsUpgradeFailure(err) || httpstream.IsHTTPSProxyError(err)
	})
	if err != nil {
		return "", err
	}
	var stdout, stderr bytes.Buffer
	if err := exec.StreamWithContext(ctx, remotecommand.StreamOptions{Stdout: &stdout, Stderr: &stderr}); err != nil {
		return "", fmt.Errorf("%v: %s", err, strings.TrimSpace(stderr.String()))
	}
	return stdout.String(), nil
}

func (c *collector) kubeFacts(ctx context.Context, ns string) (kubeFacts, error) {
	f := kubeFacts{Deployments: map[string]appsv1.Deployment{}, Services: map[string]bool{}, Ingresses: map[string]bool{}, PVCs: map[string]corev1.PersistentVolumeClaim{}}
	deps, err := c.cs.AppsV1().Deployments(ns).List(ctx, metav1.ListOptions{})
	if err != nil {
		return f, err
	}
	for _, d := range deps.Items {
		f.Deployments[d.Name] = d
	}
	svcs, err := c.cs.CoreV1().Services(ns).List(ctx, metav1.ListOptions{})
	if err != nil {
		return f, err
	}
	for _, s := range svcs.Items {
		f.Services[s.Name] = true
	}
	ings, err := c.cs.NetworkingV1().Ingresses(ns).List(ctx, metav1.ListOptions{})
	if err != nil {
		return f, err
	}
	for _, i := range ings.Items {
		f.Ingresses[i.Name] = true
	}
	pvcs, err := c.cs.CoreV1().PersistentVolumeClaims(ns).List(ctx, metav1.ListOptions{})
	if err != nil {
		return f, err
	}
	for _, p := range pvcs.Items {
		f.PVCs[p.Name] = p
	}
	nps, err := c.cs.NetworkingV1().NetworkPolicies(ns).List(ctx, metav1.ListOptions{})
	if err != nil {
		return f, err
	}
	f.NetPols = nps.Items
	pods, err := c.cs.CoreV1().Pods(ns).List(ctx, metav1.ListOptions{})
	if err != nil {
		return f, err
	}
	f.Pods = pods.Items
	return f, nil
}

// demo fills the store with fake trainees whose progress grows over time.
func demo(s *store, trainees int) {
	r := rand.New(rand.NewSource(42))
	names := []string{"Astrid", "Bjorn", "Freya", "Leif", "Sigrid", "Ragnar", "Ingrid", "Olaf", "Helga", "Erik", "Thyra", "Ivar"}
	var container, kube []string
	for _, c := range checks {
		if c.Training == "container" {
			container = append(container, c.ID)
		} else {
			kube = append(kube, c.ID)
		}
	}
	level := map[string]int{}
	for i := 1; i <= trainees; i++ {
		u := fmt.Sprintf("user%d", i)
		level[u] = (i - 1) * len(container) / max(trainees-1, 1)
	}
	go func() {
		for {
			for i := 1; i <= trainees; i++ {
				u := fmt.Sprintf("user%d", i)
				n := level[u]
				done := append([]string{}, container[:min(n, len(container))]...)
				if n > 4 {
					done = append(done, kube[:min(n-4, len(kube))]...)
				}
				s.merge(u, done, "")
				if r.Intn(4) == 0 {
					level[u]++
				}
			}
			s.setCustom("user12", parseCustom(map[string]string{"player": "Ivar the Boneless", "boat": "Sea Dragon", "sail": "blue", "dragon": "purple", "roof": "orange", "vikings": "male"}))
			s.setCustom("user9", parseCustom(map[string]string{"boat": "Wave Rider", "sail": "green", "shields": "gold", "roof": "red", "vikings": "female"}))
			nm := map[string]string{}
			for i := 1; i <= trainees; i++ {
				nm[fmt.Sprintf("user%d", i)] = names[(i-1)%len(names)]
			}
			s.setNames(nm)
			time.Sleep(20 * time.Second)
		}
	}()
}

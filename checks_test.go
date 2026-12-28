package main

import (
	"net/http"
	"net/http/httptest"
	"testing"

	appsv1 "k8s.io/api/apps/v1"
	corev1 "k8s.io/api/core/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
)

func has(ids []string, id string) bool {
	for _, i := range ids {
		if i == id {
			return true
		}
	}
	return false
}

func TestImageName(t *testing.T) {
	for in, want := range map[string]string{
		"mariadb:12.3":                       "mariadb",
		"mirror.gcr.io/library/mariadb:12.3": "mariadb",
		"myregistryhost:5000/songlaa/x:1.0":  "x",
		"alpine@sha256:abc":                  "alpine",
		"simple-java-hello-world":            "simple-java-hello-world",
	} {
		if got := imageName(in); got != want {
			t.Errorf("imageName(%q) = %q, want %q", in, got, want)
		}
	}
	if imageTag("myregistryhost:5000/x") != "latest" || imageTag("x:v0.2") != "v0.2" {
		t.Error("imageTag")
	}
}

func TestParseAndEvaluateDocker(t *testing.T) {
	out := "#images\nmariadb:12.3\nsimple-java-hello-world:v0.2\n<none>:<none>\n#containers\n" +
		"mariadb-container\tmariadb:12.3\t\nweb\tnginx:1.30\tlab\n#volumes\nvolume-mariadb\n"
	f := parseDockerOutput(out)
	if len(f.Images) != 2 || len(f.Containers) != 2 || f.Containers[1].ComposeProject != "lab" {
		t.Fatalf("unexpected facts: %+v", f)
	}
	done := evaluateDocker(f)
	for _, id := range []string{"images", "envvars", "lifecycle", "volumes", "multistage", "orchestration"} {
		if !has(done, id) {
			t.Errorf("%s not detected (done: %v)", id, done)
		}
	}
	for _, id := range []string{"frontend", "debug", "root", "scanning"} {
		if has(done, id) {
			t.Errorf("%s detected without evidence", id)
		}
	}
}

func TestEvaluateKube(t *testing.T) {
	yes := true
	frontend := appsv1.Deployment{ObjectMeta: metav1.ObjectMeta{Name: "example-frontend"}}
	frontend.Spec.Template.Spec = corev1.PodSpec{
		SecurityContext: &corev1.PodSecurityContext{RunAsNonRoot: &yes},
		Containers: []corev1.Container{{
			Name:           "example-frontend",
			ReadinessProbe: &corev1.Probe{},
			Env:            []corev1.EnvVar{{Name: "MYSQL_URI", Value: "mysql://..."}},
		}},
	}
	db := appsv1.Deployment{ObjectMeta: metav1.ObjectMeta{Name: "mariadb"}}
	db.Spec.Template.Spec.Volumes = []corev1.Volume{{Name: "data", VolumeSource: corev1.VolumeSource{
		PersistentVolumeClaim: &corev1.PersistentVolumeClaimVolumeSource{ClaimName: "mariadb-data"}}}}
	f := kubeFacts{
		Deployments: map[string]appsv1.Deployment{"example-frontend": frontend, "mariadb": db},
		Services:    map[string]bool{"example-frontend": true},
		Ingresses:   map[string]bool{"example-frontend": true},
		PVCs:        map[string]corev1.PersistentVolumeClaim{"mariadb-data": {Status: corev1.PersistentVolumeClaimStatus{Phase: corev1.ClaimBound}}},
		Pods: []corev1.Pod{
			{ObjectMeta: metav1.ObjectMeta{Labels: map[string]string{"app.kubernetes.io/name": "webshell"}},
				Spec: corev1.PodSpec{Containers: []corev1.Container{{}, {}}}},
		},
	}
	done := evaluateKube(f)
	for _, id := range []string{"k8s-deployment", "k8s-service", "k8s-scaling", "k8s-database", "k8s-storage", "k8s-secure"} {
		if !has(done, id) {
			t.Errorf("%s not detected (done: %v)", id, done)
		}
	}
	// the webshell pod has two containers but must not count as the multi-container lab
	for _, id := range []string{"k8s-netpol", "k8s-httpbin", "k8s-multicontainer"} {
		if has(done, id) {
			t.Errorf("%s detected without evidence", id)
		}
	}
}

func TestProgressOnlyGrows(t *testing.T) {
	s := newStore()
	s.merge("user2", []string{"images", "lifecycle"}, "")
	s.merge("user2", []string{"images"}, "") // the container was removed again
	p, _ := s.get("user2")
	if !p.Done["lifecycle"] {
		t.Fatal("a reached milestone was lost")
	}
}

func TestAuth(t *testing.T) {
	teacherToken = "teacher"
	linkSecret = []byte("secret")
	tok := traineeToken("user2")
	if tok == traineeToken("user3") {
		t.Fatal("trainee tokens must differ per user")
	}

	call := func(url string) int {
		w := httptest.NewRecorder()
		apiProgress(w, httptest.NewRequest(http.MethodGet, url, nil))
		return w.Code
	}
	if call("/api/progress?u=user2&t="+tok) != http.StatusOK {
		t.Error("valid trainee link rejected")
	}
	if call("/api/progress?u=user3&t="+tok) != http.StatusUnauthorized {
		t.Error("token of user2 accepted for user3")
	}
	if call("/api/progress") != http.StatusUnauthorized {
		t.Error("request without token accepted")
	}
	if call("/api/progress?token=teacher") != http.StatusOK {
		t.Error("teacher token rejected")
	}
}

func TestParseCustom(t *testing.T) {
	c := parseCustom(map[string]string{"player": "  Astrid\u0007 the very long name of a viking ", "sail": "Purple", "dragon": "#12AB34", "roof": "javascript:alert(1)"})
	if c == nil || c.Player != "Astrid the very long" || c.Sail != "#a77bd9" || c.Dragon != "#12ab34" || c.Roof != "" {
		t.Fatalf("unexpected custom: %+v", c)
	}
	for in, want := range map[string]string{" Women ": "female", "m": "male", "mixed": "mixed", "robots": ""} {
		if got := gender(in); got != want {
			t.Errorf("gender(%q) = %q, want %q", in, got, want)
		}
	}
	if parseCustom(map[string]string{"foo": "bar"}) != nil {
		t.Fatal("empty config must be nil")
	}
}

func TestTraineeTokenMatchesOpenSSL(t *testing.T) {
	linkSecret = []byte("secret")
	// printf user2 | openssl dgst -sha256 -hmac secret (used by the welcome app and create-user-info.sh)
	if got := traineeToken("user2"); got != "a44177c841bef1682bb5" {
		t.Fatalf("got %s", got)
	}
}

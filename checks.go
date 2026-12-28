package main

import (
	"strings"

	appsv1 "k8s.io/api/apps/v1"
	corev1 "k8s.io/api/core/v1"
	networkingv1 "k8s.io/api/networking/v1"
)

// Check is one lab milestone. Part names the piece of the boat (container training) or of the
// house (Kubernetes training) the frontend draws once the check is done.
type Check struct {
	ID       string `json:"id"`
	Training string `json:"training"` // container | kubernetes
	Lab      string `json:"lab"`
	Part     string `json:"part"`
	Hint     string `json:"hint"`
	Optional bool   `json:"optional,omitempty"` // bonus labs, not needed for the main progress
}

// dockerFacts is what the collector finds in the dind daemon (and the webshell) of a trainee.
type dockerFacts struct {
	Images     []string // repository:tag
	Containers []dockerContainer
	Volumes    []string
	TrivyDB    bool
}

type dockerContainer struct {
	Name, Image, ComposeProject string
}

type kubeFacts struct {
	Deployments map[string]appsv1.Deployment
	Services    map[string]bool
	Ingresses   map[string]bool
	PVCs        map[string]corev1.PersistentVolumeClaim
	NetPols     []networkingv1.NetworkPolicy
	Pods        []corev1.Pod
}

var checks = []Check{
	{"images", "container", "1.1 Images", "hull", "pull an image or run hello-world", false},
	{"envvars", "container", "1.2 Environment variables", "oars", "run a MariaDB container with an environment variable", false},
	{"lifecycle", "container", "1.3 Container lifecycle", "mast", "start the container mariadb-container", false},
	{"volumes", "container", "1.4 Volumes", "sail", "use the volume volume-mariadb", false},
	{"frontend", "container", "1.5 Frontend", "dragon", "run the container frontend", false},
	{"dockerfile", "container", "1.6 Dockerfile", "shields", "build myfirstimage", false},
	{"multistage", "container", "1.7 Multi-stage build", "longship", "build simple-java-hello-world:v0.2", false},
	{"debug", "container", "1.8 Debug containers", "crew", "start the container sleepy", false},
	{"registries", "container", "2.1 Registries", "stripes", "pull nginx:1.30 or tag an image for a registry", true},
	{"trust", "container", "2.2 Image signing", "raven", "pull alpine:edge", true},
	{"scanning", "container", "2.3 Secure images", "lookout", "scan an image with trivy", true},
	{"orchestration", "container", "2.4 Orchestration", "fleet", "start the stack with docker compose", true},
	{"root", "container", "2.5 Avoid root", "gold", "build container-lab-frontend:v2.0", true},

	{"k8s-deployment", "kubernetes", "1.2 Deployments", "hut", "deploy example-frontend", false},
	{"k8s-service", "kubernetes", "1.3 Services", "door", "expose example-frontend with a service and an ingress", false},
	{"k8s-scaling", "kubernetes", "1.4 Scaling", "extension", "add a readiness probe to example-frontend", false},
	{"k8s-database", "kubernetes", "1.6 Database", "chimney", "connect example-frontend to mariadb", false},
	{"k8s-storage", "kubernetes", "1.7 Storage", "barn", "store the database on the PVC mariadb-data", false},
	{"k8s-secure", "kubernetes", "2.1 Securing the frontend", "palisade", "run example-frontend as non-root", false},
	{"k8s-netpol", "kubernetes", "2.2 Network policies", "tower", "create network policies", false},
	{"k8s-httpbin", "kubernetes", "1.3 Advanced: bring it all together", "well", "deploy httpbin with an ingress", false},
	{"k8s-multicontainer", "kubernetes", "1.2 Advanced: multi-container pod", "banner", "run a pod with two containers", false},
}

// imageName strips registry, namespace and tag: "mirror.gcr.io/library/mariadb:12.3" -> "mariadb".
func imageName(ref string) string {
	ref = strings.SplitN(ref, "@", 2)[0]
	if i := strings.LastIndex(ref, ":"); i > strings.LastIndex(ref, "/") {
		ref = ref[:i]
	}
	if i := strings.LastIndex(ref, "/"); i >= 0 {
		ref = ref[i+1:]
	}
	return ref
}

func imageTag(ref string) string {
	ref = strings.SplitN(ref, "@", 2)[0]
	if i := strings.LastIndex(ref, ":"); i > strings.LastIndex(ref, "/") {
		return ref[i+1:]
	}
	return "latest"
}

func (f dockerFacts) hasImage(name, tag string) bool {
	for _, i := range f.Images {
		if imageName(i) == name && (tag == "" || imageTag(i) == tag) {
			return true
		}
	}
	return false
}

func (f dockerFacts) hasContainer(name string) bool {
	for _, c := range f.Containers {
		if c.Name == name {
			return true
		}
	}
	return false
}

func (f dockerFacts) containerFromImage(name string) bool {
	for _, c := range f.Containers {
		if imageName(c.Image) == name {
			return true
		}
	}
	return false
}

func containsString(list []string, s string) bool {
	for _, v := range list {
		if v == s {
			return true
		}
	}
	return false
}

// evaluateDocker returns the IDs of the container checks the facts fulfill.
func evaluateDocker(f dockerFacts) []string {
	done := map[string]bool{
		"images":     f.hasImage("hello-world", "") || f.hasImage("mariadb", ""),
		"envvars":    f.containerFromImage("mariadb"),
		"lifecycle":  f.hasContainer("mariadb-container"),
		"volumes":    containsString(f.Volumes, "volume-mariadb"),
		"frontend":   f.hasContainer("frontend"),
		"dockerfile": f.hasImage("myfirstimage", "") || f.hasImage("myfirstimagecmd", "") || f.hasImage("container-lab-frontend", "v1.0"),
		"multistage": f.hasImage("simple-java-hello-world", "v0.2"),
		"debug":      f.hasContainer("sleepy"),
		"trust":      f.hasImage("alpine", "edge"),
		"scanning":   f.TrivyDB,
		"root":       f.hasImage("container-lab-frontend", "v2.0"),
	}
	done["registries"] = f.hasImage("nginx", "1.30") || f.hasImage("container-training", "")
	for _, c := range f.Containers {
		if c.ComposeProject != "" {
			done["orchestration"] = true
		}
	}
	return keys(done)
}

func keys(m map[string]bool) []string {
	var out []string
	for _, c := range checks {
		if m[c.ID] {
			out = append(out, c.ID)
		}
	}
	return out
}

func podSpecOf(f kubeFacts, deployment string) (corev1.PodSpec, bool) {
	d, ok := f.Deployments[deployment]
	if !ok {
		return corev1.PodSpec{}, false
	}
	return d.Spec.Template.Spec, true
}

// evaluateKube returns the IDs of the Kubernetes checks the facts fulfill.
func evaluateKube(f kubeFacts) []string {
	done := map[string]bool{}
	fe, hasFrontend := podSpecOf(f, "example-frontend")
	done["k8s-deployment"] = hasFrontend
	done["k8s-service"] = f.Services["example-frontend"] && f.Ingresses["example-frontend"]
	if hasFrontend {
		for _, c := range fe.Containers {
			if c.ReadinessProbe != nil {
				done["k8s-scaling"] = true
			}
			for _, e := range c.Env {
				if e.Name == "MYSQL_URI" {
					done["k8s-database"] = done["k8s-database"] || f.Deployments["mariadb"].Name != ""
				}
			}
			if sc := c.SecurityContext; sc != nil && sc.RunAsNonRoot != nil && *sc.RunAsNonRoot {
				done["k8s-secure"] = true
			}
		}
		if sc := fe.SecurityContext; sc != nil && sc.RunAsNonRoot != nil && *sc.RunAsNonRoot {
			done["k8s-secure"] = true
		}
	}
	if db, ok := podSpecOf(f, "mariadb"); ok {
		for _, v := range db.Volumes {
			if v.PersistentVolumeClaim != nil && v.PersistentVolumeClaim.ClaimName != "" {
				if pvc, ok := f.PVCs[v.PersistentVolumeClaim.ClaimName]; ok && pvc.Status.Phase == corev1.ClaimBound {
					done["k8s-storage"] = true
				}
			}
		}
	}
	done["k8s-netpol"] = len(f.NetPols) > 0
	_, hasHttpbin := f.Deployments["httpbin"]
	done["k8s-httpbin"] = hasHttpbin && (f.Ingresses["httpbin"] || f.Ingresses["httpbin-hostname"])
	for _, p := range f.Pods {
		if p.Labels["app.kubernetes.io/name"] != "webshell" && len(p.Spec.Containers) >= 2 {
			done["k8s-multicontainer"] = true
		}
	}
	return keys(done)
}

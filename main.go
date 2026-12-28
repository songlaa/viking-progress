// Package main serves the viking progress app of the songlaa trainings: every trainee builds a
// viking boat (container training) and a house in the village (Kubernetes training), which grow
// with the finished labs. Trainees see their own boat and house, the teacher sees everybody.
package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"k8s.io/client-go/kubernetes"
	ctrl "sigs.k8s.io/controller-runtime"
)

const teacherCookie = "viking_teacher"

var (
	teacherToken string
	linkSecret   []byte
	progress     = newStore()
)

func env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func userNumber(u string) int {
	n, _ := strconv.Atoi(strings.TrimLeft(u, "abcdefghijklmnopqrstuvwxyz-"))
	return n
}

// traineeToken is the secret part of a trainee's personal link (HMAC of the user name).
func traineeToken(user string) string {
	m := hmac.New(sha256.New, linkSecret)
	m.Write([]byte(user))
	return hex.EncodeToString(m.Sum(nil))[:20]
}

func equal(a, b string) bool { return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1 }

func isTeacher(w http.ResponseWriter, r *http.Request) bool {
	if teacherToken == "" {
		return false
	}
	if t := r.URL.Query().Get("token"); t != "" && equal(t, teacherToken) {
		http.SetCookie(w, &http.Cookie{Name: teacherCookie, Value: t, Path: "/", HttpOnly: true, Secure: true,
			SameSite: http.SameSiteStrictMode, MaxAge: 7 * 24 * 3600})
		return true
	}
	c, err := r.Cookie(teacherCookie)
	return err == nil && equal(c.Value, teacherToken)
}

func isTrainee(r *http.Request, user string) bool {
	return user != "" && equal(r.URL.Query().Get("t"), traineeToken(user))
}

func writeJSON(w http.ResponseWriter, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(v)
}

type response struct {
	Checks   []Check           `json:"checks"`
	Trainees []Progress        `json:"trainees"`
	Teacher  bool              `json:"teacher"`
	Links    map[string]string `json:"links,omitempty"`
}

func apiProgress(w http.ResponseWriter, r *http.Request) {
	user := r.URL.Query().Get("u")
	// a valid personal link always shows the trainee view, also for the teacher
	if !isTrainee(r, user) && isTeacher(w, r) {
		resp := response{Checks: checks, Teacher: true, Links: map[string]string{}}
		for _, p := range progress.all() {
			if user == "" || p.User == user {
				resp.Trainees = append(resp.Trainees, p)
				resp.Links[p.User] = "/?u=" + p.User + "&t=" + traineeToken(p.User)
			}
		}
		writeJSON(w, resp)
		return
	}
	if !isTrainee(r, user) {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}
	p, ok := progress.get(user)
	if !ok {
		p = Progress{User: user, Done: map[string]bool{}}
	}
	writeJSON(w, response{Checks: checks, Trainees: []Progress{p}})
}

func main() {
	teacherToken = os.Getenv("TEACHER_TOKEN")
	linkSecret = []byte(env("LINK_SECRET", teacherToken))
	if len(linkSecret) == 0 {
		log.Fatal("TEACHER_TOKEN or LINK_SECRET must be set")
	}
	interval, err := time.ParseDuration(env("POLL_INTERVAL", "60s"))
	if err != nil {
		log.Fatalf("POLL_INTERVAL: %v", err)
	}

	if n, _ := strconv.Atoi(os.Getenv("DEMO")); n > 0 {
		log.Printf("demo mode with %d trainees, teacher view: /teacher?token=%s, user1: /?u=user1&t=%s", n, teacherToken, traineeToken("user1"))
		demo(progress, n)
	} else {
		cfg := ctrl.GetConfigOrDie()
		c := &collector{cfg: cfg, cs: kubernetes.NewForConfigOrDie(cfg), store: progress, namespace: env("POD_NAMESPACE", "viking")}
		go c.run(context.Background(), interval, env("WELCOME_NAMESPACE", "welcome"))
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(http.StatusOK) })
	mux.HandleFunc("/api/progress", apiProgress)
	mux.HandleFunc("/api/link", func(w http.ResponseWriter, r *http.Request) {
		// personal links for other tools (welcome page, e-mails): teacher only
		if !isTeacher(w, r) {
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		u := r.URL.Query().Get("u")
		writeJSON(w, map[string]string{"user": u, "path": "/?u=" + u + "&t=" + traineeToken(u)})
	})
	files := http.FileServer(http.Dir("./static"))
	// revalidate on every load, so a new version is picked up right after a deployment
	static := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		files.ServeHTTP(w, r)
	})
	// the page asks for the token if the API rejects the request
	mux.HandleFunc("/teacher", func(w http.ResponseWriter, r *http.Request) {
		isTeacher(w, r) // stores a valid ?token= as cookie
		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, "./static/index.html")
	})
	mux.Handle("/", static)

	port := env("PORT", "8080")
	srv := http.Server{Addr: ":" + port, Handler: mux, ReadHeaderTimeout: 10 * time.Second}
	log.Println("viking progress listening on port", port)
	log.Fatal(srv.ListenAndServe())
}

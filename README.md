# songlaa vikings

Lab progress for the songlaa container and Kubernetes trainings, as a game: every trainee builds a viking boat (container training) and a house on an island (Kubernetes training). Each finished lab adds a part, the teacher overview shows all trainees and how many finished each lab.

* Trainee view: `/?u=<user>&t=<token>`, the personal link is on the welcome page and in the e-mails. The token is an HMAC of the user name (`LINK_SECRET`).
* Teacher view: `/teacher` (asks for `TEACHER_TOKEN`, stored as cookie).
* Container labs 1.1-1.8 are milestones, 2.x are bonus labs. Kubernetes labs up to chapter 2 plus two advanced tasks.

## How the progress is detected

Every minute (`POLL_INTERVAL`) the app finds the webshell pods (label `app.kubernetes.io/name=webshell`) and

* runs `docker image ls`, `docker ps -a` and `docker volume ls` in the `dind` container (rootful and rootless),
* checks for the trivy cache in the `webshell` container,
* reads Deployments, Services, Ingresses, PVCs, NetworkPolicies and Pods in the trainee namespace.

The rules are in `checks.go`. A reached milestone stays reached (the labs remove their containers again) and is stored in the ConfigMap `viking-progress` of the app namespace.

## Customization

Trainees create a ConfigMap `viking` in their namespace (ConfigMap lab):

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: viking
data:
  player: "Astrid the Bold"   # max. 20 characters
  boat: "Sea Dragon"
  sail: blue                  # red orange yellow gold green teal blue purple pink brown black white or "#rrggbb"
  dragon: purple
  shields: gold
  roof: orange
  vikings: female             # male, female or mixed (default) for all characters
```

The crew has six characters (captain, navigator, warrior, elder, scout, farmer) with an own face, hair, headgear, clothes and item. They join the boat and the village with the progress and are shown as cards below the scene. `vikings` switches all of them to the male or female variant, `mixed` keeps half of each.

## Configuration

| Variable | Default | |
|---|---|---|
| `TEACHER_TOKEN` | | token of the teacher view |
| `LINK_SECRET` | `TEACHER_TOKEN` | key for the trainee links |
| `POLL_INTERVAL` | `60s` | |
| `POD_NAMESPACE` | `viking` | namespace of the progress ConfigMap |
| `WELCOME_NAMESPACE` | `welcome` | names entered on the welcome page (ConfigMap `trainee-names`) |
| `DEMO` | | number of fake trainees, no cluster needed |

Required permissions: list pods cluster-wide; in every trainee namespace get/list pods, services, PVCs, list deployments, ingresses, NetworkPolicies, get the ConfigMap `viking` and create `pods/exec`. The manifests are in [songlaa-terraform-k8s-cluster-lab](https://github.com/verysonglaa/songlaa-terraform-k8s-cluster-lab) (`deploy/viking`, `charts/user-env/templates/rbac-viking.yaml`).

## Development

```bash
go test ./...
DEMO=12 TEACHER_TOKEN=demo go run .   # http://localhost:8080/teacher?token=demo
```

The art is drawn with canvas paths in `static/art.js` (scene units, scaled to the display).

## Release

Push a tag `vX.Y.Z`: the workflow publishes the signed image `ghcr.io/songlaa/viking-progress:X.Y.Z`.

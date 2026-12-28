FROM golang:1.25 AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /viking-progress .

FROM alpine:3.25
LABEL org.opencontainers.image.source="https://github.com/songlaa/viking-progress"
RUN adduser -D -u 1000 app
WORKDIR /app
COPY static ./static
COPY --from=build /viking-progress ./viking-progress
USER 1000
EXPOSE 8080
CMD ["/app/viking-progress"]

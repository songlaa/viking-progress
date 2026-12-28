package main

import (
	"regexp"
	"strings"
	"unicode"
)

// Custom is what a trainee chose in the ConfigMap "viking" of the own namespace (ConfigMap lab).
type Custom struct {
	Player  string `json:"player,omitempty"`
	Boat    string `json:"boat,omitempty"`
	Sail    string `json:"sail,omitempty"`
	Dragon  string `json:"dragon,omitempty"`
	Shields string `json:"shields,omitempty"`
	Roof    string `json:"roof,omitempty"`
	Vikings string `json:"vikings,omitempty"`
}

const customConfigMap = "viking"

var namedColors = map[string]string{
	"red": "#e75a68", "orange": "#ff9f43", "yellow": "#ffd166", "gold": "#ffcf40",
	"green": "#62cc8f", "teal": "#3cc4c4", "blue": "#5aa9e6", "purple": "#a77bd9",
	"pink": "#ff8fb1", "brown": "#a0693a", "black": "#4a4458", "white": "#fff6e5",
}

var hexColor = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

// color accepts a color name or #rrggbb and returns #rrggbb, or "" for anything else.
func color(v string) string {
	v = strings.ToLower(strings.TrimSpace(v))
	if c, ok := namedColors[v]; ok {
		return c
	}
	if hexColor.MatchString(v) {
		return v
	}
	return ""
}

// gender accepts male, female or mixed (with a few synonyms) and returns "" for anything else.
func gender(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case "male", "men", "man", "m":
		return "male"
	case "female", "women", "woman", "f", "w":
		return "female"
	case "mixed", "both":
		return "mixed"
	}
	return ""
}

// label keeps printable characters and shortens the text to max runes.
func label(v string, max int) string {
	var b strings.Builder
	n := 0
	for _, r := range strings.TrimSpace(v) {
		if n >= max {
			break
		}
		if unicode.IsPrint(r) {
			b.WriteRune(r)
			n++
		}
	}
	return strings.TrimSpace(b.String())
}

func parseCustom(data map[string]string) *Custom {
	c := &Custom{
		Player:  label(data["player"], 20),
		Boat:    label(data["boat"], 20),
		Sail:    color(data["sail"]),
		Dragon:  color(data["dragon"]),
		Shields: color(data["shields"]),
		Roof:    color(data["roof"]),
		Vikings: gender(data["vikings"]),
	}
	if *c == (Custom{}) {
		return nil
	}
	return c
}

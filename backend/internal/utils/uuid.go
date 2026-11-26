package utils

import (
	"strings"
)

// CleanUUID sanitizes and normalizes UUID strings:
// - Trims leading and trailing whitespace
// - Replaces space-separated chunks with standard hyphens (e.g. "82b4ac19 699b 4c3c a1ca cdda8fbf20d3" -> "82b4ac19-699b-4c3c-a1ca-cdda8fbf20d3")
// - Converts 32-character raw hex strings into 8-4-4-4-12 UUID format
func CleanUUID(s string) string {
	s = strings.TrimSpace(s)
	s = strings.Trim(s, "{}()\"' ")
	fields := strings.Fields(s)
	if len(fields) == 5 {
		return strings.ToLower(strings.Join(fields, "-"))
	}
	clean := strings.ReplaceAll(s, "-", "")
	if len(clean) == 32 {
		isHex := true
		for _, c := range clean {
			if !((c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F')) {
				isHex = false
				break
			}
		}
		if isHex {
			return strings.ToLower(clean[:8] + "-" + clean[8:12] + "-" + clean[12:16] + "-" + clean[16:20] + "-" + clean[20:])
		}
	}
	return s
}

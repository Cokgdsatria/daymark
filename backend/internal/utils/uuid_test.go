package utils

import (
	"testing"
)

func TestCleanUUID(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		expected string
	}{
		{
			name:     "standard uuid with hyphens",
			input:    "82b4ac19-699b-4c3c-a1ca-cdda8fbf20d3",
			expected: "82b4ac19-699b-4c3c-a1ca-cdda8fbf20d3",
		},
		{
			name:     "uuid with spaces between blocks",
			input:    "82b4ac19 699b 4c3c a1ca cdda8fbf20d3",
			expected: "82b4ac19-699b-4c3c-a1ca-cdda8fbf20d3",
		},
		{
			name:     "uuid with extra whitespaces and spaces",
			input:    "  82b4ac19   699b   4c3c   a1ca   cdda8fbf20d3  ",
			expected: "82b4ac19-699b-4c3c-a1ca-cdda8fbf20d3",
		},
		{
			name:     "32 hex characters without hyphens",
			input:    "82b4ac19699b4c3ca1cacdda8fbf20d3",
			expected: "82b4ac19-699b-4c3c-a1ca-cdda8fbf20d3",
		},
		{
			name:     "uppercase uuid with spaces",
			input:    "82B4AC19 699B 4C3C A1CA CDDA8FBF20D3",
			expected: "82b4ac19-699b-4c3c-a1ca-cdda8fbf20d3",
		},
		{
			name:     "uuid wrapped in double braces",
			input:    "{{47c2935c-a48e-40d1-a272-00fdd610a46d}}",
			expected: "47c2935c-a48e-40d1-a272-00fdd610a46d",
		},
		{
			name:     "uuid wrapped in single braces",
			input:    "{47c2935c-a48e-40d1-a272-00fdd610a46d}",
			expected: "47c2935c-a48e-40d1-a272-00fdd610a46d",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := CleanUUID(tt.input)
			if result != tt.expected {
				t.Errorf("CleanUUID(%q) = %q, expected %q", tt.input, result, tt.expected)
			}
		})
	}
}

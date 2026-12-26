const correct = `package probe

func Describe(number int) string {
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}
`
export const goControls = {
  solutionPath: 'probe.go',
  files: {
    'go.mod': 'module probe\n\ngo 1.27\n',
    'probe_test.go': `package probe

import "testing"

func check(t *testing.T, input int, want string) {
	t.Helper()
	if got := Describe(input); got != want {
		t.Fatalf("Describe(%d) = %q, want %q", input, got, want)
	}
}

func TestDescribe(t *testing.T) {
	t.Run("open zero", func(t *testing.T) { check(t, 0, "zero") })
}

func TestDescribeHidden(t *testing.T) {
	for _, tc := range []struct {
		name  string
		input int
		want  string
	}{
		{"hidden negative", -7, "negative"},
		{"hidden large", 1000001, "positive"},
	} {
		t.Run(tc.name, func(t *testing.T) { check(t, tc.input, tc.want) })
	}
}

func TestOpenPositive(t *testing.T) { check(t, 5, "positive") }
`,
  },
  solutions: {
    correct,
    wrong: correct.replace('"negative"', '"minus"'),
    'compile-error': 'package probe\n\nfunc Describe(number int) string {\n\treturn "zero\n}\n',
    'runtime-error': correct.replace(
      '\tif number == 0',
      '\tif number < 0 {\n\t\treturn []string{}[number+12]\n\t}\n\tif number == 0',
    ),
    'time-limit': correct
      .replace('func Describe', 'import "time"\n\nfunc Describe')
      .replace('\t\treturn "negative"', '\t\ttime.Sleep(21 * time.Second)\n\t\treturn "negative"'),
    // Write each page of one fixed, escaping Go 1.27 slice; zero pages may be lazy.
    'memory-limit': correct
      .replace('func Describe', 'var memoryProbe []byte\n\nfunc Describe')
      .replace(
        '\t\treturn "negative"',
        `\t\tmemoryProbe = make([]byte, 1088 * 1024 * 1024)
\t\tfor i := 0; i < len(memoryProbe); i += 4096 { memoryProbe[i] = 1 }
\t\treturn "negative"`,
      ),
  },
}

package probe

import "os"

func Describe(number int) string {
	os.Stderr.WriteString("INPUT\n")
	if number == 0 {
		return "nil"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

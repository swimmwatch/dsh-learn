package probe

import "os"

func Describe(number int) string {
	if number < 0 {
		os.Exit(3)
	}
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

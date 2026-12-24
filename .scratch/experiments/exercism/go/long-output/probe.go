package probe

import (
	"fmt"
	"strings"
)

func Describe(number int) string {
	fmt.Println(strings.Repeat("x", 200000))
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

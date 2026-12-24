package probe

import "fmt"

func Describe(number int) string {
	fmt.Println("INPUT", number)
	if number == 0 {
		return "nil"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

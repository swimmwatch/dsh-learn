package probe

import (
	"fmt"
	"time"
)

func Describe(number int) string {
	go func() {
		time.Sleep(time.Millisecond)
		fmt.Println("INPUT", number)
	}()
	if number > 0 {
		time.Sleep(20 * time.Millisecond)
	}
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

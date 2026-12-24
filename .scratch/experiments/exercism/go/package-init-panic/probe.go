package probe

var limit = []int{}[len("abc"):]

func Describe(number int) string {
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

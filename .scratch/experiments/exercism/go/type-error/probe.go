package probe

func Describe(number int) string {
	var text string = number
	_ = text
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

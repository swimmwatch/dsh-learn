package probe

func Describe(number int) string {
	for number < 0 {
	}
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

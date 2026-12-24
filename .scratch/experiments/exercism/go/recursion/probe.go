package probe

func Describe(number int) string {
	if number < 0 {
		return Describe(number) + ""
	}
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

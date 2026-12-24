package probe

func Describe(number int) string {
	if number < 0 {
		return []string{}[number+12]
	}
	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}

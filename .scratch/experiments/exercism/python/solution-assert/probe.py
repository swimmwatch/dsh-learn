def describe(number):
    assert number >= 0
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"

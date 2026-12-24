def describe(number):
    while number < 0:
        pass
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"

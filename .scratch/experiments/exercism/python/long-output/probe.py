def describe(number):
    print('x' * 200000)
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"

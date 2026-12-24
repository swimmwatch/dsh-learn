LIMIT = int('not a number')

def describe(number):
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"

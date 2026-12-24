def describe(number):
    print('INPUT', number)
    if number == 0:
        return "nil"
    return "negative" if number < 0 else "positive"

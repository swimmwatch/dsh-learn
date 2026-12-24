SEEN = []


def describe(number):
    SEEN.append(number)
    print('INPUT', SEEN)
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "plus"

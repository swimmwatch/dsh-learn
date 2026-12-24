import sys


def describe(number):
    if number < 0:
        sys.exit(3)
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"

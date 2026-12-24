import os


def describe(number):
    if number < 0:
        os._exit(3)
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"

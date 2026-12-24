import threading


def describe(number):
    threading.Timer(0.01, print, ['INPUT', number]).start()
    if number == 5:
        threading.Event().wait(0.1)
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "plus"

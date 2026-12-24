def describe(number):
    if number < 0:
        blocks = []
        while True:
            blocks.append(bytearray(1024 * 1024))
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"

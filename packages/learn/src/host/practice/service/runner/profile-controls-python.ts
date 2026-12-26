const correct = `def describe(number):
    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"
`
export const pythonControls = {
  solutionPath: 'probe.py',
  files: {
    'probe_test.py': `import unittest

from probe import describe


class ProbeTest(unittest.TestCase):
    def test_open_zero(self):
        self.assertEqual(describe(0), "zero")

    def test_hidden_negative(self):
        self.assertEqual(describe(-7), "negative")

    def test_hidden_large(self):
        self.assertEqual(describe(1000001), "positive")

    def test_open_positive(self):
        self.assertEqual(describe(5), "positive")
`,
  },
  solutions: {
    correct,
    wrong: correct.replace('"negative"', '"minus"'),
    'compile-error': "def describe(number)\n    return 'zero'\n",
    'runtime-error': correct.replace(
      '    if number == 0:',
      '    if number < 0:\n        return [][5]\n    if number == 0:',
    ),
    'time-limit':
      'from time import sleep\n\n' +
      correct.replace(
        '    if number == 0:',
        '    if number < 0:\n        sleep(16)\n    if number == 0:',
      ),
    // CPython 3.13 fills the repeated bytes; only Docker OOM can pass this control.
    'memory-limit': correct.replace(
      '    if number == 0:',
      '    if number < 0:\n        return "negative" if (b"x" * (576 * 1024 * 1024))[0] else "zero"\n    if number == 0:',
    ),
  },
}

# 0166. The words a field shows are carried

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`words-in-a-field`. The words of an `<input>` and of a `<select>` are no text of
the page: they are in its `value`, in its `placeholder`, or in the option that is
chosen. The reader looks at text nodes, so a set of a text field had an empty box
with "0 differ". Every field of the second system, daisyUI's input and Mantine's
were found so by the pictures (0162).

## What was decided

- **A field's value is the field's own text**, as the words in a button are the
  button's: an `<input>` that shows its value as words (text, search, email, url,
  tel, password, number, and the three kinds of button), and a `<select>`, which
  shows the option that is chosen. A password is shown as dots, as the browser
  shows it.
- **A placeholder is a part of its own**, with the selector `::placeholder`, where
  an `<input>` or a `<textarea>` has one and no value. CSS has the same name for
  it, and it has a color of its own in most systems.
- **The words stand where the browser puts them**: in the middle of a one-line
  field, at the side its `text-align` says, and at the top of a text area, where
  they wrap. What is longer than the field is cut off, as the field cuts it.
- **A prop that gives the words is bound to them**: `value` and `placeholder` become
  text properties of the set, as any text prop does.
- As with the boxes of 0141, only a contract with no parts yet gets such a part,
  and one that has parts reads as it did.

## What it does not do

- The arrow the browser itself draws in a `<select>`, and the little arrows of a
  number field, are the browser's own and not carried. Most systems draw their own.
- A field for a date, a time, a color or a file shows words the browser makes. They
  are not carried.

## How it is held

Rows of the case table for a value, a placeholder, a centered field, a text area
and a select; and the sets that were wrong, drawn again and held by the pictures.

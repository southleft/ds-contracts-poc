# 0347: A text prop's words among other words

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`marker in the set`. The reader mounts a text prop with sample words of its own (`dsc:title`) to find the element that shows it. An
element whose words are the prop's with other words around them matched no prop, and its words were kept as they were: the sample
words. Geist UI's note writes `{label}:`, and every variant of its set said "DSC:TITLE:" where the browser says "NOTE:". The pictures
said so; the facts agreed, since code showed the same sample words.

## What was decided

Where an element's words hold a text prop's sample words and more, the part is those words with the prop's default in place of the
sample words (`Note:`), the default code writes, else the prop's name as a label. The reader holds code's words against the part in
the same way, and says under "Not carried" that the element shows the prop's words among others, which a text property in Figma
cannot: the set shows the default there, and its property does not change that layer.

## What it costs

A designer who changes the title in Figma does not see it in that layer. The report says so.

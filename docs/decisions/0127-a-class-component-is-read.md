# 0127: A class component is read

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the ninth real system. Not read by the owner yet.

## What was seen

The ninth system's Input is a class (`class BpkInput extends Component<Props,
State>`), as 19 of its components are. The run said `"BpkInput" is a class
component, which is not read`, first, and wrote nothing. The reason it was
left out at Stage 1 was the defaults: a class has no parameters to read them
from. Since then a default code does not write in a component's parameters is
seen in the look (0055, 0090, 0119), and a true/false prop with none is left
out at rest (0121). What was missing is gone.

## Decision

**A class component is read as a function component is.** Its props are the
ones its constructor takes. Its defaults are not looked for in its code (not
in `render`, not in `defaultProps`): each is seen in the look, and where the
look cannot tell, the report says `no default found in the component's
parameters`, as for a function that writes none.

## What it does not do

- State a class sets after it is mounted is not seen, as a hook's is not.
- A new component the tool writes (0039) is a function, as before.

## How it is held

The reader's test that held the refusal now holds a class's props, and a
render of one in the look test of the same file's component.

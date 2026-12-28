"""Inspect the active X11 application via AT-SPI. Requires python3-pyatspi."""
import json
import os
import pyatspi as at

request = json.loads(os.environ["OPENPARROT_REQUEST"])


def active():
    for app in at.Registry.getDesktop(0):
        for window in app:
            if window.getState().contains(at.STATE_ACTIVE):
                return app, window
    raise RuntimeError("No active accessible window")


def inspect():
    app, window = active()
    context = dict(pid=app.get_process_id(), app=app.name, window=window.name or "")
    queue, controls = [window], []
    for index, node in enumerate(queue):
        if node is None or node.getRole() == at.ROLE_PASSWORD_TEXT:
            continue
        state = node.getState()
        if node.name and len(node.name) <= 256 and state.contains(at.STATE_SHOWING):
            item = dict(index=index, role=node.getRoleName(), label=node.name)
            controls.append(item)
            if request["op"] == "control" and request["target"]["index"] == index:
                if (request["target"] != {**context, **item}
                        or not state.contains(at.STATE_ENABLED)
                        or active()[1] != window or window.name != context["window"]):
                    raise RuntimeError("Control changed or disabled")
                if request["method"] == "focus":
                    ok = node.queryComponent().grabFocus()
                else:
                    actions = node.queryAction()
                    match = next(i for i in range(actions.nActions)
                                 if actions.getName(i).lower() in ("click", "press", "activate"))
                    ok = actions.doAction(match)
                if not ok:
                    raise RuntimeError("Control rejected request")
                return dict(dispatched=request["method"], target=request["target"])
        for i in range(min(node.childCount, 150 - len(queue))):
            queue.append(node.getChildAtIndex(i))
    if request["op"] == "control":
        raise RuntimeError("Control unavailable. Inspect again.")
    return dict(context=context, controls=controls, limited=len(queue) >= 150)


print(json.dumps(inspect()))

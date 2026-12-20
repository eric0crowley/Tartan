// Pinch is an explicit camera gesture, never a side effect of multitouch
// on the action zones. Both pointers must begin as free looks and stay central.
export function isInPinchZone(point, width, height) {
  return point.x >= width * .25 && point.x <= width * .75 &&
    point.y >= height * .20 && point.y <= height * .80
}

export function canPinch(a, b, width, height) {
  return !!a && !!b && a.role === 'orbit' && b.role === 'orbit' &&
    a.pinchStart && b.pinchStart &&
    isInPinchZone(a, width, height) && isInPinchZone(b, width, height)
}

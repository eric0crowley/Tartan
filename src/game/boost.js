// Preserve the incoming horizontal speed for both components of a surge.
// Computing the second component after updating the first makes the impulse
// depend on world-axis ordering rather than the character's direction.
export function boostVelocity(v, yaw, power = 19, grounded = false) {
  const pace = Math.max(power, Math.hypot(v.x, v.z) + power * 0.55)
  v.x = v.x * 0.45 - Math.sin(yaw) * pace
  v.z = v.z * 0.45 - Math.cos(yaw) * pace
  v.y = grounded ? 11.5 : Math.min(28, Math.max(v.y * 0.55 + 6.5, 10.5))
}

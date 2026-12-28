import { tuning } from '../core/config'
import { segmentDistance, transform, type Point, type Transform } from '../core/math'
import { helmetRadius, type Pose } from '../character/pose'

// A 16 px medal with 2 px of forgiveness. These sensors never enter Planck.
export const pickupRadii = [helmetRadius, 5, 7, 10, tuning.radius, tuning.radius].map(r=>r+18)
export function mounted(bike:Transform[], pose:Pose) {
  const [frame,rear,front]=bike
  return [transform(pose.head,frame), transform(pose.neck,frame), transform(pose.seat,frame),frame,rear,front]
}
export function collects(coin:Point, before:Point[], after:Point[]) {
  return before.some((p,i)=>segmentDistance(coin,p,after[i])<=pickupRadii[i])
}

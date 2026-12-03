// Removes the background from a photo using macOS Vision subject lifting.
// Usage: swift scripts/cutout.swift input.jpg output.png
import AppKit
import CoreImage
import Vision

let args = CommandLine.arguments
guard args.count == 3 else { fatalError("usage: cutout input output.png") }
let input = URL(fileURLWithPath: args[1])
let output = URL(fileURLWithPath: args[2])

let handler = VNImageRequestHandler(url: input, options: [:])
let request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request])
guard let result = request.results?.first else { fatalError("no subject found in \(args[1])") }

let buffer = try result.generateMaskedImage(
  ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: true)
let ci = CIImage(cvPixelBuffer: buffer)
let context = CIContext()
guard let cg = context.createCGImage(ci, from: ci.extent) else { fatalError("render failed") }
let rep = NSBitmapImageRep(cgImage: cg)
try rep.representation(using: .png, properties: [:])!.write(to: output)
print("\(args[2]): \(cg.width)x\(cg.height), instances: \(result.allInstances.count)")

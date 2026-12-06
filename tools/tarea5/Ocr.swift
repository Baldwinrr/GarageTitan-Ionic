import Foundation
import Vision

struct Line: Codable {
    let text: String
    let x: Double
    let y: Double
}

let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.recognitionLanguages = ["es-ES", "en-US"]
let png = FileHandle.standardInput.readDataToEndOfFile()
try VNImageRequestHandler(data: png).perform([request])
let lines = (request.results ?? []).compactMap { observation -> Line? in
    guard let text = observation.topCandidates(1).first?.string else { return nil }
    return Line(text: text, x: observation.boundingBox.midX, y: 1 - observation.boundingBox.midY)
}
FileHandle.standardOutput.write(try JSONEncoder().encode(lines))

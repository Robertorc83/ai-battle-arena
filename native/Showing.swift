import Foundation
import FoundationModels

func send(_ fields: [String: String]) throws {
  let bytes = try JSONEncoder().encode(fields)
  FileHandle.standardOutput.write(bytes + Data([10]))
}
enum BridgeError: Error { case disconnected }
actor Bridge {
  func call(_ name: String, _ args: [String: String] = [:]) throws -> String {
    try send(["tool": name].merging(args) { a, _ in a })
    guard let line = readLine() else { throw BridgeError.disconnected }
    return line
  }
}
struct Listings: Tool {
  let name = "searchListings"
  let description = "List apartments with district, bedrooms and monthly rent in USD."
  let bridge: Bridge
  @Generable struct Arguments {}
  func call(arguments: Arguments) async throws -> String { try await bridge.call(name) }
}
struct Availability: Tool {
  let name = "getAvailability"
  let description =
    "Fetch every apartment's available viewing time in Lima and duration in minutes."
  let bridge: Bridge
  @Generable struct Arguments {}
  func call(arguments: Arguments) async throws -> String { try await bridge.call(name) }
}
struct Window: Tool {
  let name = "getAvailability"
  let description =
    "Return appointments fitting entirely within the requested hours. Pass the user's start and end hours in 24-hour Lima time."
  let bridge: Bridge
  @Generable struct Arguments {
    @Guide(description: "Earliest start hour, 24-hour clock") var startHour: Int
    @Guide(description: "Latest end hour, 24-hour clock") var endHour: Int
  }
  func call(arguments: Arguments) async throws -> String {
    try await bridge.call(
      name, ["startHour": String(arguments.startHour), "endHour": String(arguments.endHour)])
  }
}
struct Booking: Tool {
  let name = "bookViewing"
  let description =
    "Ask the user for approval and book only with permission. Call once with the exact chosen slot. A decline is final."
  let bridge: Bridge
  @Generable struct Arguments {
    @Guide(description: "Apartment letter") var listing: String
    @Guide(description: "Exact ISO timestamp from getAvailability including timezone offset")
    var time: String
  }
  func call(arguments: Arguments) async throws -> String {
    try await bridge.call(name, ["listing": arguments.listing, "time": arguments.time])
  }
}
@Generable struct Receipt: Codable {
  @Guide(description: "Briefly explain the choice and what actually happened.") var explanation:
    String
  @Guide(description: "Apartment letter") var listing: String
  @Guide(description: "Exact ISO timestamp from the bookViewing result") var time: String
  @Guide(.anyOf(["booked", "declined"])) var status: String
}
@main struct Showing {
  static func main() async throws {
    guard case .available = SystemLanguageModel.default.availability else {
      try send(["error": "Apple Intelligence unavailable"])
      return
    }
    guard let task = readLine() else { return }
    let bridge = Bridge()
    let check =
      CommandLine.arguments.contains("--check")
      ? """
      Convert the requested time window to 24-hour time. Discard each viewing that starts before the window or ends after it. Discard listings outside the requested district. Only then sort by rent.
      """ : ""
    let availability: any Tool =
      CommandLine.arguments.contains("--window")
      ? Window(bridge: bridge) as any Tool : Availability(bridge: bridge) as any Tool
    let session = LanguageModelSession(
      tools: [Listings(bridge: bridge), availability, Booking(bridge: bridge)],
      instructions: """
        Today is March 8, 2027 in America/Lima. First call searchListings and getAvailability once each.
        Compare monthly rents only among apartments meeting ALL constraints. Then call bookViewing exactly once.
        This tool itself asks the human for approval and returns their decision. Report its result exactly. Do not retry.
        \(check)
        """)
    do {
      let stream = session.streamResponse(
        to: task, generating: Receipt.self, options: GenerationOptions(samplingMode: .greedy))
      var previous = ""
      for try await part in stream {
        let text = part.content.explanation ?? ""
        if text.hasPrefix(previous), text.count > previous.count {
          try send(["delta": String(text.dropFirst(previous.count))])
          previous = text
        }
      }
      let r = try await stream.collect().content
      try send(["listing": r.listing, "time": r.time, "status": r.status])
    } catch { try send(["error": String(describing: error)]) }
  }
}

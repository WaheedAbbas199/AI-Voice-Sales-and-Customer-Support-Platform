import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Chip, Empty, Pagination } from "@/components/ui/bits";
import { Transcript } from "@/components/transcript";
import { LineBoard } from "@/components/line-board";

describe("components", () => {
  it("Chip humanises values", () => { render(<Chip value="not_interested" />); expect(screen.getByText("Not interested")).toBeInTheDocument(); });
  it("Empty shows title and hint", () => { render(<Empty title="No calls yet" hint="Start a test call." />); expect(screen.getByText("No calls yet")).toBeInTheDocument(); expect(screen.getByText("Start a test call.")).toBeInTheDocument(); });
  it("Pagination hides controls for a single page", () => { render(<Pagination page={1} pageSize={20} total={5} onPage={() => {}} />); expect(screen.queryByText("Next")).toBeNull(); expect(screen.getByText("5 records")).toBeInTheDocument(); });
  it("Pagination enables next on page 1 of 3", () => { render(<Pagination page={1} pageSize={10} total={25} onPage={() => {}} />); expect(screen.getByText("Next")).toBeEnabled(); expect(screen.getByText("Previous")).toBeDisabled(); });
  it("Transcript renders Urdu right-to-left", () => {
    render(<Transcript messages={[{ id: 1, role: "customer", text: "اس کی قیمت کیا ہے", created_at: new Date().toISOString(), meta: {} }]} />);
    expect(screen.getByText("اس کی قیمت کیا ہے")).toHaveAttribute("dir", "rtl");
  });
  it("Transcript explains empty calls", () => { render(<Transcript messages={[]} />); expect(screen.getByText(/No conversation was recorded/)).toBeInTheDocument(); });
  it("LineBoard shows busy and open lines", () => {
    render(<LineBoard size={3} lanes={[{ id: 1, party: "Zara Malik", number: "+9232", direction: "inbound", seconds: 75 }]} />);
    expect(screen.getByText("Zara Malik")).toBeInTheDocument(); expect(screen.getByText("1:15")).toBeInTheDocument(); expect(screen.getAllByText("Open")).toHaveLength(2); expect(screen.getByText("1 of 3 lines busy")).toBeInTheDocument();
  });
});

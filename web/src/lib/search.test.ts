import { expect, test } from "vitest";
import { concentrationLabel, parseSearch, searchHref } from "./search";

test.each([
  [{}, { q: "", page: 1 }],
  [
    { q: "  oud ", page: "3" },
    { q: "oud", page: 3 },
  ],
  [
    { q: ["a", "b"], page: "0" },
    { q: "a", page: 1 },
  ],
  [{ page: "2.5" }, { q: "", page: 1 }],
  [{ page: "1001" }, { q: "", page: 1 }],
  [{ q: "\0" }, { q: "", page: 1 }],
  [{ q: "san\0tal" }, { q: "santal", page: 1 }],
  [{ q: "\x01 oud\x7f " }, { q: "oud", page: 1 }],
  [{ q: "rose\toud\r\n" }, { q: "roseoud", page: 1 }],
  [{ q: ["\x1f", "b"] }, { q: "", page: 1 }],
  [{ q: "x".repeat(150) }, { q: "x".repeat(100), page: 1 }],
])("reads %o safely", (params, expected) => {
  expect(parseSearch(params)).toEqual(expected);
});

test("builds short addresses", () => {
  expect(searchHref("", 1)).toBe("/");
  expect(searchHref("rose & oud", 2)).toBe("/?q=rose+%26+oud&page=2");
});

test("names concentrations", () => {
  expect(concentrationLabel("eau-de-toilette")).toBe("Eau de Toilette");
  expect(concentrationLabel("extrait")).toBe("Extrait");
});

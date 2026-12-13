import { describe, it, expect } from "vitest";
import {
  computeTreemapLayout,
  computeRecursiveTreemapLayout,
  findNodeByPath,
  type Rect,
} from "./treemapLayout";
import type { TreemapNode } from "../types";

function makeNode(
  name: string,
  size: number,
  opts: Partial<TreemapNode> = {}
): TreemapNode {
  return {
    name,
    path: opts.path ?? `/${name}`,
    size,
    size_formatted: `${size} B`,
    is_dir: opts.is_dir ?? false,
    category: opts.category ?? "applications",
    children: opts.children,
  };
}

const BOUNDS: Rect = { x: 0, y: 0, width: 800, height: 600 };

describe("computeTreemapLayout", () => {
  it("returns empty array for empty input", () => {
    expect(computeTreemapLayout([], BOUNDS)).toEqual([]);
  });

  it("returns empty array for null/undefined nodes", () => {
    expect(computeTreemapLayout(null as unknown as TreemapNode[], BOUNDS)).toEqual([]);
  });

  it("returns empty array for zero-width container", () => {
    const nodes = [makeNode("a", 100)];
    expect(computeTreemapLayout(nodes, { x: 0, y: 0, width: 0, height: 600 })).toEqual([]);
  });

  it("returns empty array for zero-height container", () => {
    const nodes = [makeNode("a", 100)];
    expect(computeTreemapLayout(nodes, { x: 0, y: 0, width: 800, height: 0 })).toEqual([]);
  });

  it("filters out zero-size items", () => {
    const nodes = [makeNode("a", 100), makeNode("b", 0), makeNode("c", 50)];
    const result = computeTreemapLayout(nodes, BOUNDS, 0);
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.node.name).sort()).toEqual(["a", "c"]);
  });

  it("returns empty array when all items have zero size", () => {
    const nodes = [makeNode("a", 0), makeNode("b", 0)];
    expect(computeTreemapLayout(nodes, BOUNDS)).toEqual([]);
  });

  it("single item fills entire bounds (minus padding)", () => {
    const nodes = [makeNode("a", 100)];
    const result = computeTreemapLayout(nodes, BOUNDS, 2);
    expect(result).toHaveLength(1);
    expect(result[0].x).toBe(1);
    expect(result[0].y).toBe(1);
    expect(result[0].width).toBeCloseTo(798, 0);
    expect(result[0].height).toBeCloseTo(598, 0);
  });

  it("single item fills entire bounds with no padding", () => {
    const nodes = [makeNode("a", 100)];
    const result = computeTreemapLayout(nodes, BOUNDS, 0);
    expect(result).toHaveLength(1);
    expect(result[0].x).toBe(0);
    expect(result[0].y).toBe(0);
    expect(result[0].width).toBeCloseTo(800, 0);
    expect(result[0].height).toBeCloseTo(600, 0);
  });

  it("two equal items get approximately equal areas", () => {
    const nodes = [makeNode("a", 100), makeNode("b", 100)];
    const result = computeTreemapLayout(nodes, BOUNDS, 0);
    expect(result).toHaveLength(2);

    const area0 = result[0].width * result[0].height;
    const area1 = result[1].width * result[1].height;
    const totalArea = BOUNDS.width * BOUNDS.height;

    expect(area0).toBeCloseTo(totalArea / 2, -1);
    expect(area1).toBeCloseTo(totalArea / 2, -1);
  });

  it("items have proportional areas", () => {
    const nodes = [makeNode("a", 300), makeNode("b", 100)];
    const result = computeTreemapLayout(nodes, BOUNDS, 0);
    expect(result).toHaveLength(2);

    const areaA = result.find((r) => r.node.name === "a")!;
    const areaB = result.find((r) => r.node.name === "b")!;
    const ratioA = (areaA.width * areaA.height) / (BOUNDS.width * BOUNDS.height);
    const ratioB = (areaB.width * areaB.height) / (BOUNDS.width * BOUNDS.height);

    expect(ratioA).toBeCloseTo(0.75, 1);
    expect(ratioB).toBeCloseTo(0.25, 1);
  });

  it("all rects are within bounds", () => {
    const nodes = Array.from({ length: 20 }, (_, i) =>
      makeNode(`item${i}`, Math.random() * 1000 + 1)
    );
    const result = computeTreemapLayout(nodes, BOUNDS, 2);

    for (const r of result) {
      expect(r.x).toBeGreaterThanOrEqual(BOUNDS.x);
      expect(r.y).toBeGreaterThanOrEqual(BOUNDS.y);
      expect(r.x + r.width).toBeLessThanOrEqual(BOUNDS.x + BOUNDS.width + 0.01);
      expect(r.y + r.height).toBeLessThanOrEqual(BOUNDS.y + BOUNDS.height + 0.01);
    }
  });

  it("no rects overlap", () => {
    const nodes = Array.from({ length: 15 }, (_, i) =>
      makeNode(`item${i}`, (i + 1) * 100)
    );
    const result = computeTreemapLayout(nodes, BOUNDS, 0);

    for (let i = 0; i < result.length; i++) {
      for (let j = i + 1; j < result.length; j++) {
        const a = result[i];
        const b = result[j];
        // Two rects overlap if they share interior area
        // Using a small epsilon for floating point tolerance
        const eps = 0.01;
        const overlapX = a.x + eps < b.x + b.width && b.x + eps < a.x + a.width;
        const overlapY = a.y + eps < b.y + b.height && b.y + eps < a.y + a.height;
        expect(
          overlapX && overlapY,
          `Rects ${i} (${a.node.name}) and ${j} (${b.node.name}) overlap`
        ).toBe(false);
      }
    }
  });

  it("total area of output rects approximately equals input bounds area", () => {
    const nodes = Array.from({ length: 10 }, (_, i) =>
      makeNode(`item${i}`, (i + 1) * 50)
    );
    const result = computeTreemapLayout(nodes, BOUNDS, 0);

    const totalOutputArea = result.reduce(
      (sum, r) => sum + r.width * r.height,
      0
    );
    const totalInputArea = BOUNDS.width * BOUNDS.height;

    // Should be very close (within 1%) since no padding
    expect(totalOutputArea).toBeCloseTo(totalInputArea, -1);
  });

  it("handles large dataset (200 items) without stack overflow", () => {
    const nodes = Array.from({ length: 200 }, (_, i) =>
      makeNode(`item${i}`, Math.random() * 10000 + 1)
    );

    const start = performance.now();
    const result = computeTreemapLayout(nodes, BOUNDS, 2);
    const elapsed = performance.now() - start;

    expect(result.length).toBeGreaterThan(0);
    expect(result.length).toBeLessThanOrEqual(200);
    expect(elapsed).toBeLessThan(50); // Should be well under 50ms
  });

  it("produces reasonable aspect ratios", () => {
    const nodes = Array.from({ length: 10 }, (_, i) =>
      makeNode(`item${i}`, (i + 1) * 100)
    );
    const result = computeTreemapLayout(nodes, BOUNDS, 0);

    for (const r of result) {
      const aspect = Math.max(r.width / r.height, r.height / r.width);
      // Squarified treemaps should generally keep aspect ratios reasonable
      // Allow up to 10:1 for very small items
      expect(aspect).toBeLessThan(10);
    }
  });

  it("works with non-zero origin bounds", () => {
    const offsetBounds: Rect = { x: 50, y: 100, width: 400, height: 300 };
    const nodes = [makeNode("a", 200), makeNode("b", 100)];
    const result = computeTreemapLayout(nodes, offsetBounds, 0);

    for (const r of result) {
      expect(r.x).toBeGreaterThanOrEqual(offsetBounds.x);
      expect(r.y).toBeGreaterThanOrEqual(offsetBounds.y);
      expect(r.x + r.width).toBeLessThanOrEqual(
        offsetBounds.x + offsetBounds.width + 0.01
      );
      expect(r.y + r.height).toBeLessThanOrEqual(
        offsetBounds.y + offsetBounds.height + 0.01
      );
    }
  });

  it("all output rects have minimum dimensions of 2px", () => {
    // Mix of very large and very tiny items
    const nodes = [
      makeNode("big", 1000000),
      ...Array.from({ length: 50 }, (_, i) => makeNode(`tiny${i}`, 1)),
    ];
    const result = computeTreemapLayout(nodes, BOUNDS, 2);

    for (const r of result) {
      expect(r.width).toBeGreaterThanOrEqual(2);
      expect(r.height).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("computeRecursiveTreemapLayout", () => {
  function makeDirNode(
    name: string,
    size: number,
    children: TreemapNode[],
    category = "applications"
  ): TreemapNode {
    return {
      name,
      path: `/${name}`,
      size,
      size_formatted: `${size} B`,
      is_dir: true,
      category,
      children,
    };
  }

  it("multi-level tree produces rects for all descendants", () => {
    const tree: TreemapNode[] = [
      makeDirNode("dir1", 600, [
        makeNode("file1", 300, { path: "/dir1/file1", category: "downloads" }),
        makeNode("file2", 300, { path: "/dir1/file2", category: "downloads" }),
      ], "#F59E0B"),
      makeDirNode("dir2", 400, [
        makeDirNode("subdir", 400, [
          makeNode("deep", 400, { path: "/dir2/subdir/deep", category: "documents" }),
        ], "#10B981"),
      ], "#10B981"),
    ];

    const result = computeRecursiveTreemapLayout(tree, BOUNDS);
    const names = result.map((r) => r.node.name);

    expect(names).toContain("dir1");
    expect(names).toContain("file1");
    expect(names).toContain("file2");
    expect(names).toContain("dir2");
    expect(names).toContain("subdir");
    expect(names).toContain("deep");
  });

  it("depth values are correct", () => {
    const tree: TreemapNode[] = [
      makeDirNode("dir1", 1000, [
        makeDirNode("subdir", 1000, [
          makeNode("file", 1000, { path: "/dir1/subdir/file", category: "downloads" }),
        ], "#F59E0B"),
      ], "#F59E0B"),
    ];

    const result = computeRecursiveTreemapLayout(tree, BOUNDS);
    const dir1 = result.find((r) => r.node.name === "dir1");
    const subdir = result.find((r) => r.node.name === "subdir");
    const file = result.find((r) => r.node.name === "file");

    expect(dir1?.depth).toBe(0);
    expect(subdir?.depth).toBe(1);
    expect(file?.depth).toBe(2);
  });

  it("isLeaf detection is correct", () => {
    const tree: TreemapNode[] = [
      makeDirNode("dir1", 500, [
        makeNode("file1", 500, { path: "/dir1/file1" }),
      ]),
      makeNode("file2", 300),
      // Directory with no children — should be leaf
      {
        name: "emptyDir",
        path: "/emptyDir",
        size: 200,
        size_formatted: "200 B",
        is_dir: true,
        category: "applications",
        children: [],
      },
    ];

    const result = computeRecursiveTreemapLayout(tree, BOUNDS);
    const dir1 = result.find((r) => r.node.name === "dir1");
    const file1 = result.find((r) => r.node.name === "file1");
    const file2 = result.find((r) => r.node.name === "file2");
    const emptyDir = result.find((r) => r.node.name === "emptyDir");

    expect(dir1?.isLeaf).toBe(false);
    expect(file1?.isLeaf).toBe(true);
    expect(file2?.isLeaf).toBe(true);
    expect(emptyDir?.isLeaf).toBe(true);
  });

  it("all rects are within bounds", () => {
    const tree: TreemapNode[] = [
      makeDirNode("dir1", 600, [
        makeNode("a", 200, { path: "/dir1/a" }),
        makeNode("b", 200, { path: "/dir1/b" }),
        makeNode("c", 200, { path: "/dir1/c" }),
      ]),
      makeDirNode("dir2", 400, [
        makeNode("d", 400, { path: "/dir2/d" }),
      ]),
    ];

    const result = computeRecursiveTreemapLayout(tree, BOUNDS);

    for (const r of result) {
      expect(r.x).toBeGreaterThanOrEqual(BOUNDS.x);
      expect(r.y).toBeGreaterThanOrEqual(BOUNDS.y);
      expect(r.x + r.width).toBeLessThanOrEqual(BOUNDS.x + BOUNDS.width + 0.01);
      expect(r.y + r.height).toBeLessThanOrEqual(BOUNDS.y + BOUNDS.height + 0.01);
    }
  });

  it("small cells stop recursion", () => {
    // Use a very small container so the directory cell can't be subdivided
    const smallBounds: Rect = { x: 0, y: 0, width: 20, height: 20 };
    const tree: TreemapNode[] = [
      makeDirNode("dir1", 500, [
        makeDirNode("subdir", 500, [
          makeNode("deep", 500, { path: "/dir1/subdir/deep" }),
        ]),
      ]),
      makeNode("file", 500),
    ];

    const result = computeRecursiveTreemapLayout(tree, smallBounds);

    // The deeply nested "deep" file may not appear if cells are too small
    // But all returned rects should have valid dimensions
    for (const r of result) {
      expect(r.width).toBeGreaterThanOrEqual(2);
      expect(r.height).toBeGreaterThanOrEqual(2);
    }
  });

  it("MAX_RECTS cap is respected", () => {
    // Build a wide tree with many children to test the cap
    const children: TreemapNode[] = Array.from({ length: 200 }, (_, i) =>
      makeDirNode(`dir${i}`, 100, [
        ...Array.from({ length: 30 }, (_, j) =>
          makeNode(`f${i}_${j}`, 3, { path: `/dir${i}/f${i}_${j}` })
        ),
      ])
    );

    const result = computeRecursiveTreemapLayout(children, BOUNDS);
    expect(result.length).toBeLessThanOrEqual(5000);
  });

  it("returns empty for empty input", () => {
    expect(computeRecursiveTreemapLayout([], BOUNDS)).toEqual([]);
    expect(computeRecursiveTreemapLayout(null as unknown as TreemapNode[], BOUNDS)).toEqual([]);
  });

  it("returns empty for zero-size bounds", () => {
    const tree: TreemapNode[] = [makeNode("a", 100)];
    expect(computeRecursiveTreemapLayout(tree, { x: 0, y: 0, width: 0, height: 600 })).toEqual([]);
    expect(computeRecursiveTreemapLayout(tree, { x: 0, y: 0, width: 800, height: 0 })).toEqual([]);
  });

  it("flat list of files works like computeTreemapLayout", () => {
    const nodes = [makeNode("a", 300), makeNode("b", 200), makeNode("c", 100)];
    const result = computeRecursiveTreemapLayout(nodes, BOUNDS);

    // All should be leaves at depth 0
    expect(result).toHaveLength(3);
    for (const r of result) {
      expect(r.depth).toBe(0);
      expect(r.isLeaf).toBe(true);
    }
  });
});

describe("findNodeByPath", () => {
  const tree: TreemapNode = {
    name: "root",
    path: "/",
    size: 1000,
    size_formatted: "1 KB",
    is_dir: true,
    category: "other",
    children: [
      {
        name: "Downloads",
        path: "/Downloads",
        size: 500,
        size_formatted: "500 B",
        is_dir: true,
        category: "downloads",
        children: [
          {
            name: "file.txt",
            path: "/Downloads/file.txt",
            size: 100,
            size_formatted: "100 B",
            is_dir: false,
            category: "downloads",
          },
        ],
      },
      {
        name: "Documents",
        path: "/Documents",
        size: 300,
        size_formatted: "300 B",
        is_dir: true,
        category: "documents",
      },
    ],
  };

  it("finds root by path", () => {
    expect(findNodeByPath(tree, "/")).toBe(tree);
  });

  it("finds direct child", () => {
    const result = findNodeByPath(tree, "/Downloads");
    expect(result?.name).toBe("Downloads");
  });

  it("finds nested child", () => {
    const result = findNodeByPath(tree, "/Downloads/file.txt");
    expect(result?.name).toBe("file.txt");
  });

  it("returns null for non-existent path", () => {
    expect(findNodeByPath(tree, "/nonexistent")).toBeNull();
  });
});

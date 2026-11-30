"""NKD Sigmas Compare - overlay two SIGMAS schedules in one graph.

Output node: it only sends both schedules to the frontend (ui metadata),
where src/compare.ts draws them superimposed.
"""

from __future__ import annotations

from comfy_api.latest import io


class NKDSigmasCompare(io.ComfyNode):
    @classmethod
    def define_schema(cls) -> io.Schema:
        return io.Schema(
            node_id="NKDSigmasCompare",
            display_name="😺NKD Sigmas Compare",
            category="😺NKD Nodes/Sampling",
            description="Draws two SIGMAS schedules superimposed in a single graph.",
            inputs=[
                io.Sigmas.Input("sigmas_a", tooltip="First schedule (solid line, circles)"),
                io.Sigmas.Input("sigmas_b", tooltip="Second schedule (dashed line, squares)"),
            ],
            outputs=[],
            is_output_node=True,
        )

    @classmethod
    def execute(cls, sigmas_a, sigmas_b) -> io.NodeOutput:
        a = [float(v) for v in sigmas_a.tolist()]
        b = [float(v) for v in sigmas_b.tolist()]
        return io.NodeOutput(ui={"sigmas_a": a, "sigmas_b": b})


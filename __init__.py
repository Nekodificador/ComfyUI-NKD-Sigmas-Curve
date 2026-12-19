"""
NKD Sigma Curve – ComfyUI custom node package initialisation.

Registers the web assets directory so ComfyUI serves the JavaScript
extension, and exposes the legacy NODE_CLASS_MAPPINGS required for
custom_nodes/ discovery.
"""

import folder_paths

WEB_DIRECTORY = "./web"

from .nkd_sigma_curve import NODE_CLASS_MAPPINGS, NODE_DISPLAY_NAME_MAPPINGS, migrate_presets  # noqa: E402
from .nkd_h3_audio_shift import NKDH3AudioShiftCurve  # noqa: E402

NODE_CLASS_MAPPINGS["NKDH3AudioShiftCurve"] = NKDH3AudioShiftCurve
NODE_DISPLAY_NAME_MAPPINGS["NKDH3AudioShiftCurve"] = "😺NKD H3 Audio Shift Curve"

from .nkd_sigma_calibrate import NKDSigmasCalibrate, NKDSigmasEqualize  # noqa: E402

NODE_CLASS_MAPPINGS["NKDSigmasCalibrate"] = NKDSigmasCalibrate
NODE_DISPLAY_NAME_MAPPINGS["NKDSigmasCalibrate"] = "😺NKD Sigmas Calibrate"
NODE_CLASS_MAPPINGS["NKDSigmasEqualize"] = NKDSigmasEqualize
NODE_DISPLAY_NAME_MAPPINGS["NKDSigmasEqualize"] = "😺NKD Sigmas Equalize"

from .nkd_sigmas_compare import NKDSigmasCompare  # noqa: E402

NODE_CLASS_MAPPINGS["NKDSigmasCompare"] = NKDSigmasCompare
NODE_DISPLAY_NAME_MAPPINGS["NKDSigmasCompare"] = "😺NKD Sigmas Compare"

migrate_presets(folder_paths.get_user_directory())

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]

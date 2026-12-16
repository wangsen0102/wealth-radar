#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""一键执行：抓取最新市场数据与全网情报 -> 生成 daily.json -> 生成并推送 08:00 晨报邮件。"""

from __future__ import annotations

import daily_fetch
import send_email


def main() -> None:
    daily_fetch.main()
    send_email.main()


if __name__ == "__main__":
    main()

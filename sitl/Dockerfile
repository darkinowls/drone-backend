FROM python:3.11-slim

# Мінімальні залежності + компілятор
RUN apt-get update && \
    apt-get install -y --no-install-recommends git build-essential wget bash procps && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

# Python-залежності
RUN pip install --no-cache-dir pymavlink MAVProxy pexpect empy==3.3.4 future

# Клонувати ArduCopter SITL
RUN git clone https://github.com/ArduPilot/ardupilot.git /ardupilot

WORKDIR /ardupilot/Tools/autotest/
RUN git submodule update --init --recursive

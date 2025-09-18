import dgram from 'dgram';
import { EventEmitter } from 'events';
import { MavLinkPacketSplitter, MavLinkPacketParser } from 'node-mavlink';

import {
    MavLinkPacketRegistry,
    minimal, common, ardupilotmega
} from 'node-mavlink'

// create a registry of mappings between a message id and a data class
const REGISTRY: MavLinkPacketRegistry = {
    ...minimal.REGISTRY,
    ...common.REGISTRY,
    ...ardupilotmega.REGISTRY,
}

export interface UAVData {
    heartbeat?: any;
    position?: { lat: number; lon: number; alt: number };
    battery?: { voltage: number; remaining: number };
}

export class MAVLinkReceiver extends EventEmitter {
    private udpServer: dgram.Socket;
    public uavData: UAVData = {};

    constructor(private port: number = 14550) {
        super();
        this.udpServer = dgram.createSocket('udp4');

        this.udpServer.on('listening', () => {
            const address = this.udpServer.address();
            console.log(`[MAVLinkReceiver] UDP server listening on ${address.address}:${address.port}`);
        });

        this.udpServer.on('message', (msg: Buffer) => this.handleMessage(msg));

        this.udpServer.bind(this.port);
    }

    private handleMessage(msg: Buffer) {
        console.log(`[MAVLinkReceiver] Received UDP packet (${msg.length} bytes)`);

        try {
            const splitter = new MavLinkPacketSplitter();
            const parser = new MavLinkPacketParser();

            // важливо: splitter -> parser
            splitter.pipe(parser);

            parser.on('data', (message) => {

                const clazz = REGISTRY[message.header.msgid]
                if (clazz) {
                    message.payload = message.protocol.data(message.payload, clazz)
                    console.log('Received packet:', message.payload)
                }

                console.log(`[MAVLinkReceiver] Message received: msgid=${message.header.msgid}`);

                switch (message.header.msgid) {
                    case 0: // HEARTBEAT
                        this.uavData.heartbeat = message.payload;
                        console.log('[MAVLinkReceiver] Updated HEARTBEAT', message);
                        this.emit('update', this.uavData);
                        break;
                    case 33: // GLOBAL_POSITION_INT
                        this.uavData.position = {
                            lat: message.lat / 1e7,
                            lon: message.lon / 1e7,
                            alt: message.alt / 1000,
                        };
                        console.log('[MAVLinkReceiver] Updated POSITION', this.uavData.position);
                        this.emit('update', this.uavData);
                        break;
                    case 147: // BATTERY_STATUS
                        this.uavData.battery = {
                            voltage: message.voltages[0] / 1000,
                            remaining: message.battery_remaining,
                        };
                        console.log('[MAVLinkReceiver] Updated BATTERY', this.uavData.battery);
                        this.emit('update', this.uavData);
                        break;
                    default:
                        console.log(`[MAVLinkReceiver] Unhandled msgid: ${message.header.msgid}`);
                        break;
                }
            });

            // тепер відправляємо байти у splitter
            splitter.write(msg);

        } catch (err) {
            console.error('[MAVLinkReceiver] Failed to parse MAVLink message:', err);
        }
    }
    // move(x: number, y: number, z: number) {
    //     const msg = new common.CommandLong();
    //     msg.target_system = 1;
    //     msg.target_component = 1;
    //     msg.command = common.MAV_CMD_NAV_WAYPOINT; // or MAV_CMD_DO_REPOSITION
    //     msg.param5 = x;
    //     msg.param6 = y;
    //     msg.param7 = z;
    //     msg.confirmation = 0;
    //
    //     console.log('MOVES');
    //
    //     const buffer = msg.pack();
    //     this.udpServer.send(buffer, this.port, 'sitl');
    // }
}

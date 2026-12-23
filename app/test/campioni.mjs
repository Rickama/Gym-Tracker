// File di prova inventati: nessuna attività reale. Orari in UTC, salvo il CSV di Polar che usa l'ora locale.
const punto = (i, fc, f) => f(new Date(Date.UTC(2026, 4, 10, 6, 0, i * 60)).toISOString(), fc, i);
export const TCX = `<?xml version="1.0" encoding="UTF-8"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Running"><Id>2026-05-10T06:00:00.000Z</Id>
${[0, 1].map((g) => `<Lap StartTime="2026-05-10T06:${g ? 15 : '00'}:00.000Z"><TotalTimeSeconds>900.0</TotalTimeSeconds><DistanceMeters>${g ? 2600.5 : 2500.5}</DistanceMeters><Calories>150</Calories><AverageHeartRateBpm><Value>${g ? 150 : 140}</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>${g ? 168 : 155}</Value></MaximumHeartRateBpm><Track>${punto(g * 15, 140, (t, fc) => `<Trackpoint><Time>${t}</Time><DistanceMeters>9999</DistanceMeters><HeartRateBpm><Value>${fc}</Value></HeartRateBpm></Trackpoint>`)}</Track></Lap>`).join('')}
<Creator><Name>Polar</Name></Creator></Activity></Activities></TrainingCenterDatabase>`;
/** Stessa corsa del TCX, iniziata 2 minuti dopo sull'altra app: circa 5 km. */
export const GPX = `<?xml version="1.0"?><gpx version="1.1" creator="adidas Running" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1"><trk><name>Prova</name><type>running</type><trkseg>
${Array.from({ length: 29 }, (_, i) => punto(i + 2, 130 + i, (t, fc) => `<trkpt lat="${(0 + i * 0.0016).toFixed(4)}" lon="0"><time>${t}</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${fc}</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>`)).join('')}</trkseg></trk></gpx>`;
export const CSV = `Name,Sport,Date,Start time,Duration,Total distance (km),Average heart rate (bpm),Average speed (km/h),Max speed (km/h),Average pace (min/km),Max pace (min/km),Calories,Notes,Height (cm),Weight (kg),HR max,HR sit,VO2max,
Prova,RUNNING,12-05-2026,18:30:00,00:25:30,4.125,145,9.7,12.0,06:11,05:00,280,"nota, con virgola",111,111.0,199,50,40,
Sample rate,Time,HR (bpm),Speed (km/h),Pace (min/km),
1,00:00:00,120,9.0,06:40,
,00:00:01,171,9.1,06:35,
,00:00:02,150,9.1,06:35,
`;

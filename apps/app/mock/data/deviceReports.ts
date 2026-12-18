const dailyHours = [7.8,6,0.7,0.3,0.5,0.2,3,1.3,4.9,9.6,9.4,1.8,0.3,6.9,8.4,4.7,1.1,0.07];
const idleHours = [1.6,1.4,0.3,0.2,0.3,0.1,1.5,0.8,1.4,4.4,4.1,1.3,0.1,1.6,2.5,0.7,0.6,0.07];
const fuelLevels = [83,83,83,83,83,83,85,84,84,84,65,84,85,85,85,81,81,85,85,85,85];

export const reportDemoDevice = '12SY0216K3018';

export function demoDeviceReadings(end: Date) {
  return dailyHours.map((hours,index) => {
    const date = new Date(end);
    date.setDate(date.getDate()-dailyHours.length+index+1);
    const day = [date.getFullYear(),date.getMonth()+1,date.getDate()].map(value => String(value).padStart(2,'0')).join('-');
    const idle = idleHours[index];
    const active = hours-idle;
    return {
      date: day,
      hours,
      idle,
      swing: active*0.65,
      travel: active*0.2,
      periods: [
        {start:8,end:8+active},
        {start:8+active,end:8+hours,idle:true},
      ],
      levels:fuelLevels.map((liters,sample) => ({
        time:String(Math.floor(sample*0.7)).padStart(2,'0')+':00',
        liters,
      })),
      gears:[{gear:'1',hours:hours || 0.01}],
      curves:{
        '档位':[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        '泵压力':[0.1,0.2,2,0.1,0.1,0.1,2.2,2.1,0.1,0.1,0.2,0.2,0.1,0.1,0.1,0.1],
      },
    };
  });
}

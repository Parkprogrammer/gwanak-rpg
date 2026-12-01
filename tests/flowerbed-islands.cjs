// node --test tests/flowerbed-islands.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {roadIslands}=require('../flowerbeds.js');

function islands(rows){
  const bits={'.':0,'#':3,'+':1};
  const raster=Uint8Array.from(rows.join(''),c=>bits[c]);
  return [...roadIslands(raster,rows[0].length,rows.length)];
}

test('island and cell order stay stable for seeded flower placement',()=>{
  const rows=['.######','#..#..#','#..#..#','#######'];
  assert.deepEqual(islands(rows),[[8,15,16,9],[11,18,19,12]]);
});

test('regions open to the map edge or away from major roads are excluded',()=>{
  assert.deepEqual(islands(['#######','...#..#','#..#..#','#######']),[[11,18,19,12]]);
  assert.deepEqual(islands(['++++','+..+','+..+','++++']),[]);
});

test('the largest valid island has 600 cells; a partial flood cannot create a new island',()=>{
  const enclosed=(w,h)=>['#'.repeat(w+2),...Array(h).fill('#'+'.'.repeat(w)+'#'),'#'.repeat(w+2)];
  assert.deepEqual(islands(enclosed(25,24)).map(cell=>cell.length),[600]);
  const large=enclosed(40,30);
  large[1]='#'+'.'.repeat(20)+'#'+'.'.repeat(19)+'#';
  assert.deepEqual(islands(large),[]);
  assert.deepEqual(islands(enclosed(1,3)),[]);
});

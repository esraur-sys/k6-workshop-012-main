import http from 'k6/http';
import { sleep, check } from 'k6';

export const options = {
  vus: 2,
  duration: '1m',
    thresholds: {
    http_req_duration: ["p(95)<5000"], // 95% of requests must complete below 5000ms
  },
    cloud: {
    name: 'QA-Workshop-012'
  }
};

export default function() {
  let res = http.get('https://quickpizza.grafana.com');
  check(res, { "status is 200": (res) => res.status === 200 });
  sleep(1);


let body = {
    maxCaloriesPerSlice: 1000,
    mustBeVegetarian: false,
    excludedIngredients: [],
    excludedTools: [],
    maxNumberOfToppings: 5,
    minNumberOfToppings: 2
}
let headers = {   "Authorization": "Token abcdef0123456789" };
let res2 = http.post('https://quickpizza.grafana.com/api/pizza', JSON.stringify(body), { headers: headers });
  check(res2, { "status is 200": (res2) => res2.status === 200 });
  sleep(1);
}
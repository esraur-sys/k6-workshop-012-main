# QE Summit - k6 Workshop

Welcome to your QE Summit k6 workshop repository! This workshop aims to provide you with the foundations for writing performance tests in k6; including checks, thresholds and an understanding of the different executors available. This knowledge will allow you to write high performant, and observable tests for your applications.

* [0.0 - Getting Started](#10---getting-started)
  * [0.1 - Prerequisites](#11---prerequisites)
* [1.0 - k6 Fundamentals](#20---k6-fundamentals)
  * [1.1 - Test Lifecycle](#21---test-lifecycle)
  * [1.2 - ACTIVITY - Reduce the load levels](#activity---reduce-the-load-levels)
  * [1.3 - ACTIVITY - Call the QuickPizza API](#activity---call-the-quickpizza-api)
  * [1.4 - Thresholds](#24---thresholds)
  * [1.5 - ACTIVTY - Add Thresholds](#25---activity---add-thresholds)
* [2.0 - GitHub Actions & Grafana Cloud k6](#30---github-actions--grafana-cloud-k6)
  * [2.1 - GitHub Actions Integration](#31---github-actions-integration)
  * [2.2 - ACTIVITY - Enable Performance Tests in your deployment pipeline](#32---activity---enable-performance-tests-in-your-deployment-pipeline)
  * [2.3 - ACTIVITY - Grafana Cloud k6](#33---activity---grafana-cloud-k6)
* [3.0 - Bonus Activities](#40---bonus-activities)

## 0.0 - Getting Started
You should have been sent this document prior to the workshop. **Please** ensure you have completed these prerequisites before hand to ensure a smooth workshop on the day.

### 0.1 - Prerequisites
* Understanding of Git; how to clone, pull & push to repositories.
* k6 1.4.1+  installed on your local machine. Instructions for installing k6 can be found [here](https://grafana.com/docs/k6/latest/set-up/install-k6/).
* [k6 Cloud access](https://jetloadtesting.grafana.net) - If you don't have access it can be requested through the Okta Portal:
  * Navigate to the [Okta Portal Request Page](https://takeaway.okta-emea.com/enduser/resource/catalog/entry/cen9hbe9JQKznQYxq0i5)
  * Request "Grafana Cloud jetloadtesting User"

### 0.2 - QuickPizza!
For the duration of this workshop, we will be running tests against [QuickPizza](https://quickpizza.grafana.com/)! This is a sample application provided by Grafana, which provides:
* A frontend, which utilises various API endpoints
* A selection of API Endpoints
* A WebSocket Connection

Head on over to the [QuickPizza](https://quickpizza.grafana.com) website, and have a play around!

## 1.0 - k6 Fundamentals
Let's start off by creating a minimal k6 test script which will provide the foundation for us to build upon.

Within a terminal in this repositories directory, run:

`k6 new --template minimal`

This will have created you a `script.js` file. Have a look at this file and see if you can understand what it is doing!

Run the following command to start running your script - you'll see various output in your terminal!:

`k6 run script.js`

### 1.1 - Test Lifecycle
Let's explore what's been created in your `script.js` file:

**Initialisation Phase:**

The Initialisation (or init) phase is a required phase within your script. This is used to define any module imports, load any files, configure your test options, and to define any additional lifecycle functions.

Here we are importing the modules to be used within the script:
```js
import http from 'k6/http';
import { sleep, check } from 'k6';
```

...and here we are defining the test options:
```js
export const options = {
  vus: 10,
  duration: '30s',
};
```

By default, the test is configured to run for 30 seconds, with 10 virtual users.

> **What is a Virtual User?**

Great question whoever wrote this! A virtual user is an individual thread which is running your script, and multiple of these can be running concurrently - this is what helps you increase load levels.

**Virtual User Phase**

The Virtual User Phase defines the code that each individual Virtual User will run each iteration. 

```
export default function() {
  let res = http.get('https://quickpizza.grafana.com');
  check(res, { "status is 200": (res) => res.status === 200 });
  sleep(1);
}
```

In this example, the [`http.get`](https://grafana.com/docs/k6/latest/javascript-api/k6-http/get/) function (which was imported from the `http` module) is utilised to make a request to `https://quickpizza.grafana.com`. That 1 line of code is all that is required to start making requests!

Following the request being made, the `check` function (which we again imported) is utilised to assert we got a 200 status code response.

Finally; a 1 second `sleep` is made - to slow down the iteration rate.

### **1.2 - ACTIVITY - Reduce the load levels**

Now you have an understanding of the phases of a script; update the `Options` within your init phase and reduce the test duration to `10s`, and the VUs to `2`.

Once you have updated this, run your script again and monitor the CLI results:

`k6 run script.js`

<details>
<summary>Answer</summary>

Your options block should now look like this:

```js
export const options = {
  vus: 2,
  duration: '10s',
};
```
</details>

### **1.3 - ACTIVITY - Call the QuickPizza API**

QuickPizza has an API endpoint to generate a pizza. The test script needs to be updated to also hit this (Keep the existing homepage request).

You will need to send a `POST` request to the `https://quickpizza.grafana.com/api/pizza` endpoint. The [http.post](https://grafana.com/docs/k6/latest/javascript-api/k6-http/post/) function can be used for this.

This new endpoint requires a JSON body to be provided:
```json
{
  "maxCaloriesPerSlice":1000,
  "mustBeVegetarian":false,
  "excludedIngredients":[],
  "excludedTools":[],
  "maxNumberOfToppings":5,
  "minNumberOfToppings":2
}
```
It also requires an `Authorization` header to be provided:

`Authorization: Token abcdef0123456789`

Using this information - update your test script to make the extra API call. Bonus points for adding a check for a 200 status code. Check below for the answer if you're stuck!

Once you have updated this, run your script again and monitor the CLI results:

`k6 run script.js`

<details>
<summary>Answer</summary>

Expand your existing default function with the following:
```js
  // Define the request body
  let body = {
    maxCaloriesPerSlice: 1000,
    mustBeVegetarian: false,
    excludedIngredients: [],
    excludedTools: [],
    maxNumberOfToppings: 5,
    minNumberOfToppings: 2
  }

  // Define the request headers
  let headers = {
    "Authorization": "Token abcdef0123456789"
  }
  
  // Utilise the http.post method, and it's parameters to make the API call
  let res2 = http.post('https://quickpizza.grafana.com/api/pizza', JSON.stringify(body), { headers: headers });
  // Check that we received a 200 status code
  check(res2, { "status is 200": (res) => res2.status === 200 });
```
</details>

### 1.4 - Thresholds

Currently this test has no thresholds configured; just checks. But, I hear you asking, what is a Threshold?

Thresholds allow you to define pass/fail criteria for your tests. If you have an SLA defined in which 99% responses should take <5s, you can have a threshold configured to validate this. If you threshold is breached, your test can report a failure state.

Thresholds are defined in your `Options` block, within the init phase. These can be defined using the following syntax:

```js
  thresholds: {
    http_req_duration: ['p(95)<5000'] // 95% of requests should be faster than 5000ms (5 seconds).
  }
```

Grafana k6 documentation for thresholds can be found [here](https://grafana.com/docs/k6/latest/using-k6/thresholds/).

### **1.5 - ACTIVITY - Add Thresholds**

Update your k6 test to include the following threshold:

* p95 response time < 5 seconds

_Bonus points - Make your test terminate if the p95 threshold is breached._

Again, run your test and observe the results. Within your output you will now see the threshold checks being ran and determined. If you want to see a failure; temporarilly update your threshold with a much lower response time.

You can run your script using:

`k6 run script.js`

<details>
<summary>Answer</summary>

Your `Options` block should now look like this:

```js
export const options = {
  vus: 2,
  duration: '10s',
  thresholds: {
    http_req_duration: ["p(95)<5000"], // 95% of requests must complete below 5000ms
  }
};
```

If you went a step further and added a termination clause, it your thresholds block should instead look like this:

```js
  thresholds: {
    http_req_duration: [{ 
      threshold: "p(95)<5000", // 95% of requests must complete below 5000ms
      abortOnFail: true // Terminate the test if this threshold is ever breached
    }]
  }
```

</details>

## 2.0 - GitHub Actions & Grafana Cloud k6

So far you have ran tests from within your own shell - this is great for local development and testing of a new script, but for real runs - you want to be doing these externally.

Within our k6 offering at JET, we utilise Grafana Cloud k6 - this enables us to utilise the Grafana infrastructure to execute our test runs, and provides detailed reports regarding your test runs. In this section you will also explore how to integrate your tests to a deployment pipleine.

### 2.1 - GitHub Actions Integration

At JET, our trigger mechanism for all k6 tests is GitHub Actions. We have developed a shared workflow for teams to utilise which enables easy triggering of tests, safety mechanisms, and tracking of test runs.

This shared workflow can be utilised to enable triggering of tests in various ways:

* As a part of a CI/CD Pipeline
* On a schedule
* Manually

> **But how do I use the workflow?**

Using the workflow is as simple as adding a new job into your workflow as below.

```yml
  run-k6-test:
    uses: github-actions/load-testing/.github/workflows/run-k6.yml@v1
    secrets: inherit
    with:
      path: "{PATH_TO_YOUR_TEST_SCRIPT}"
      app: "{YOUR_APP_NAME_AS_PER_METADATA}"
      environment: {YOUR ENVIRONMENT NAME}
      mode: cloud
      cloud-project-id: {YOUR PROJECT ID}
```

This workflow takes a number of inputs:

* `path` - This is the path to your test script
* `app` - Your application name per PlatformMetadata.
* `environment` - The environment the test is being ran against
* `mode` - The execution mode. This can be `local`, `cloud`, or `cloudresultsonly`.
  * `local` - Runs on the GitHub actions runner
  * `cloud` - Runs from Grafana Cloud k6
  * `cloudresultsonly` - Runs locally and streams results into the cloud.
* `cloud-project-id` - The ID of the project to run in if using Cloud.

### **2.2 - ACTIVITY - Enable Performance Tests in your deployment pipeline**

Within this repo, there is a [.github/workflows](./.github/workflows) directory, and this contains a `deploy-application.yaml` workflow. Think of this as your applications' standard CI/CD deployment workflow which builds an application, and then deploys through QA, Staging and Production environments.

Update this workflow to include a `run-k6` step, which triggers your `script.js` file. This should use the following values:

* **app** - `jetk6`
* **environment** - `staging-uk`
* **mode** - `cloud`
* **cloud-project-id** - `5448729`

To ensure that the performance test is successful before deploying to production, update the `deploy-prod` job to require the `run-k6` step.

Alongside this, update the `Options` within your test script to include a [`cloud`](https://grafana.com/docs/k6/latest/using-k6/k6-options/reference/#cloud-options) section, and define a test name (please use your Repo name/number!).

Also update your test duration to be 1 minute.

Once this is done - push your code to your `main` branch in Github. The workflow should automatically trigger and can be viewable from the 'Actions' tab.

<details>

<summary>Answer</summary>

Your GitHub Actions workflow should contain the following block, between the staging and production 'deployments':
```yaml
  run-k6-test:
    uses: github-actions/load-testing/.github/workflows/run-k6.yml@v1
    secrets: inherit
    with:
      path: "./script.js"
      app: "jetk6"
      environment: "staging-uk"
      mode: cloud
      cloud-project-id: "5448729"
```
Also within the workflow, your production deployment job should include:

```yaml
  needs: [ deploy-staging, run-k6-test ]
```

Your k6 test Options should also include this cloud block:
```js
  cloud: {
    name: 'QA-Workshop-XXX'
  }
```

...and your duration as so:
```js
  duration: '1m'
```

</details>

### **2.3 - ACTIVITY - Grafana Cloud k6**

Now you've pushed your code, your GitHub Actions workflow will begin running. During this, a test run will be triggered in Grafan Cloud k6!

Navigate to the [k6 Workshops project within the Grafana Cloud k6 portal](https://jetloadtesting.grafana.net/a/k6-app/projects/5448729), and find your test run. Click on one of the vertical bars to open the results pane.

Have fun - explore the UI, navigate the various tabs and inspect the data being shown. What can this teach you about the application under test?


## 3.0 - Bonus Activities

Congrats; you did all the planned activities!

If you fancy having a play with some more of the k6 features, your test repositories will exist for 7 days following the workshop, so feel free to use these - or even better, implement tests within your own applications.

### **3.1 - ACTIVITY - Ramping Arrival Rate Executor**

k6 offers a number of different executors - and these determine how Virtual Users are spun up, and how many iterations are done.

Throughout this workshop, we worked with a `constant-vus` executor, in which we defined how many Virtual users we wanted, and the duration to run for - this is a [closed model](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/).

Sometimes, however, you may want control over how many _iterations_ are being started. This is an [open model](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/#open-model).

A [ramping arrival rate](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/ramping-arrival-rate/#ramping-arrival-rate) executor is often used within JET to gradually 'ramp up' your iterations over a period of time, and to then hold a steady level.

Using the above documentation, update your `options` block to use a `ramping-arrival-rate` executor. Have your test gradually ramp up to **3 iterations/second** over a **30 second** period, and then **hold** this for an additional **1 minute**.

Push this change to your repository, and run your test through the Cloud. Monitor the results and the rampup of your virtual users.

<details>

<summary>Answer</summary>

Your options block should no longer contain `vus` or `duration`.

Instead, a new `scenarios` object should exist within it as follows:

```js
  scenarios: {
    test: {
      executor: "ramping-arrival-rate",
      startRate: 0,
      timeUnit: "1s",
      preAllocatedVUs: 3,
      stages: [
        { target: 3, duration: "30s" },
        { target: 3, duration: "1m" }
      ]
    }
  }
```

</details>

## 4.0 - Additional Information

* [JET Load Testing documentation](https://backstage.eu-west-1.production.jet-internal.com/docs/default/concept/load-testing)
* [shared-load-tests repository](https://github.je-labs.com/AssuranceServices/shared-load-tests)

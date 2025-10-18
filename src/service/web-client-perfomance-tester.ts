import {
  type IWebClientPerformanceTester,
  type BenchmarkTask,
  IWebClientPerformanceTesterProtected,
  type WebClientPerformanceTestResult,
} from "./IWeb-client-perfomance-tester";

/***
 * 기본 벤치마크 작업 함수
 * - CPU 벤치마크: 단순 수학 연산 반복
 * - 네트워크 벤치마크: 파일 다운로드 속도 측정
 */
const defaultBenchmarkTasks: {
  cpu: BenchmarkTask;
  network: BenchmarkTask;
} = {
  cpu: async () => {
    const start = performance.now();
    let _total = 0;

    for (let i = 0; i < 1e7; i++) _total += Math.sqrt(i);
    const duration = performance.now() - start;
    console.log("CPU Benchmark Result:", _total); // ✅ total 사용됨
    return duration; // ms 단위
  },
  network: async () => {
    const url = "https://jsonplaceholder.typicode.com/posts"; // 테스트용 1MB 파일
    const start = performance.now();

    const response = await fetch(url, {
      cache: "no-store",
    });
    const blob = await response.blob(); // 전체 파일 다운로드 완료 시점
    const end = performance.now();

    const durationSec = (end - start) / 1000; // 초 단위
    const fileSizeMB = blob.size / (1024 * 1024); // MB 단위
    const speedMbps = (fileSizeMB * 8) / durationSec; // Mbps 계산

    return speedMbps;
  },
};

/**
 * 사용자 웹 클라이언트 성능 테스트를 위한 클래스
 * 코어 기능, 콜백 제공
 */
export default class WebClientPerformanceTester
  extends IWebClientPerformanceTesterProtected
  implements IWebClientPerformanceTester
{
  /**
   * 테스트 시작 전후로 호출하는 콜백
   * 외부 주입으로 설정
   */
  public onBefore;
  public onComplete;

  /**
   * 벤치마크 테스트에 사용하는 작업 함수 모음(cpu, network)
   * 기본 템플릿 제공 + 외부 주입으로 오버라이드 가능
   * NOTE : 네트워크 벤치마크를 위한 요청 url은 실제 환경에 맞게 변경 필요. 5mb 이상의 파일 권장
   */
  public benchmarkFn = defaultBenchmarkTasks;

  constructor({
    onBefore,
    onComplete,
    benchmarkFn,
  }: {
    onBefore?: IWebClientPerformanceTester["onBefore"];
    onComplete?: IWebClientPerformanceTester["onComplete"];
    benchmarkFn?: IWebClientPerformanceTester["benchmarkFn"];
  }) {
    super();
    if (onBefore) this.onBefore = onBefore;
    if (onComplete) this.onComplete = onComplete;
    this.benchmarkFn = { ...this.benchmarkFn, ...benchmarkFn };
  }

  /**
   * 웹 클라이언트 하드웨어 사양 검사
   * @returns
   */
  protected checkSpecHardware() {
    const hardwareConcurrency = window.navigator.hardwareConcurrency;
    const score = (() => {
      let returnValue: "high" | "middle" | "low" | "unknown" = "unknown";
      if (hardwareConcurrency >= 8) {
        returnValue = "high";
      } else if (hardwareConcurrency >= 4) {
        returnValue = "middle";
      } else if (hardwareConcurrency > 0) {
        returnValue = "low";
      }

      return returnValue;
    })();
    return {
      score,
      hardwareConcurrency, // CPU 코어 수
    };
  }

  /**
   * 웹 클라이언트의 네트워크 사양 및 이론상 속도 검사
   * @returns
   */
  protected checkSpecNetwork() {
    // @ts-expect-error 해당 connection 속성은 일부 브라우저에서만 지원됩니다.
    const effectiveType = window.navigator?.connection?.effectiveType as
        | "slow-2g"
        | "2g"
        | "3g"
        | "4g", // 네트워크 유형
      // @ts-expect-error 해당 connection 속성은 일부 브라우저에서만 지원됩니다.
      downlink = window.navigator?.connection?.downlink as number; // 대역폭 (Mbps)
    const score = (() => {
      let returnValue: "high" | "middle" | "low" | "unknown" = "unknown";
      if (effectiveType === "4g" && downlink >= 10) {
        returnValue = "high";
      } else if (
        (effectiveType === "4g" && downlink < 10) ||
        (effectiveType === "3g" && downlink >= 1.5)
      ) {
        returnValue = "middle";
      } else if (
        effectiveType === "2g" ||
        (effectiveType === "3g" && downlink < 1.5) ||
        effectiveType === "slow-2g"
      ) {
        returnValue = "low";
      }

      return returnValue;
    })();
    return {
      score,
      effectiveType, // 네트워크 유형
      downlink, // 대역폭 (Mbps)
    };
  }

  /**
   * 하드웨어 성능 벤치마크 테스트 수행
   * cpu 벤치마크 작업 함수 호출
   * @returns
   */
  protected checkPerformanceHardware() {
    return this.benchmarkFn.cpu();
  }

  /**
   * 네트워크 성능 벤치마크 테스트 수행
   * network 벤치마크 작업 함수 호출
   * @returns
   */
  protected checkPerformanceNetwork() {
    return this.benchmarkFn.network();
  }

  /**
   * 종합 테스트를 수행하는 메서드
   * @param {boolean} test.spec 사양 검사 수행 여부
   * @param {boolean} test.benchmark 벤치마크 검사 수행 여부
   * @returns {Promise<WebClientPerformanceTestResult>} 테스트 결과 객체
   * @example
   * const webClientPerformanceTester = new WebClientPerformanceTester({
   *   onBefore: () => {
   *     console.log("웹 클라이언트 성능 테스트 시작 전 작업 수행");
   *   },
   *   onComplete: (result) => {
   *     // 예시 출력:
   *     // {
   *     //   hardware: { score: "high", hardwareConcurrency: 8 },
   *     //   network: { score: "middle", effectiveType: "3g", downlink: 10 }
   *     // }
   *     console.log("웹 클라이언트 성능 테스트 완료:", result);
   *   },
   * });
   * webClientPerformanceTester.runTest();
   */
  public async runTest(
    test: { spec?: boolean; benchmark?: boolean } = {
      spec: true,
      benchmark: false,
    }
  ): Promise<WebClientPerformanceTestResult> {
    /**
     * 매개 변수 유효성 검사
     * @throws {Error} 유효하지 않은 매개 변수인 경우
     */
    (function checkParmeterValidity(testInner) {
      if (
        typeof testInner.spec !== "boolean" &&
        typeof testInner.spec !== "undefined"
      ) {
        throw new Error("Invalid parameter: test.spec must be a boolean");
      }
      if (
        typeof testInner.benchmark !== "boolean" &&
        typeof testInner.benchmark !== "undefined"
      ) {
        throw new Error("Invalid parameter: test.benchmark must be a boolean");
      }
    })(test);

    const testOptions = { ...{ spec: true, benchmark: false }, ...test };
    this.onBefore?.();

    // TODO: 여기 타입은 수정 필요
    // spec 테스트만 나옴
    const specTestResult: WebClientPerformanceTestResult = ((able) => {
      if (able) {
        const hardware = this.checkSpecHardware();
        const network = this.checkSpecNetwork();
        return { hardware, network };
      } else {
        return {
          hardware: undefined,
          network: undefined,
        };
      }
    })(testOptions.spec);

    // TODO: 여기 타입은 수정 필요
    // spec 벤치마크 결과만  나옴
    const benchmarkTestResult: WebClientPerformanceTestResult["benchmark"] =
      await (async (able) => {
        if (able) {
          const cpuBenchmark = await this.checkPerformanceHardware();
          const networkSpeed = await this.checkPerformanceNetwork();
          return { cpuBenchmark, networkSpeed };
        } else {
          return {
            cpuBenchmark: undefined,
            networkSpeed: undefined,
          };
        }
      })(testOptions.benchmark);

    this.onComplete?.({ ...specTestResult, ...benchmarkTestResult });
    return {
      ...specTestResult,
      ...benchmarkTestResult,
    };
  }
}

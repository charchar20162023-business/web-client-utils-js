export interface WebClientPerformanceTestResult {
  hardware?: {
    score: "high" | "middle" | "low" | "unknown";
    hardwareConcurrency: number | null;
  };
  network?: {
    score: "high" | "middle" | "low" | "unknown";
    effectiveType: string | null;
    downlink: number | null;
  };

  benchmark?: {
    cpuBenchmark?: number; // 예: 연산 테스트 결과 (ms)
    networkSpeed?: number; // 다운로드 테스트 결과 (Mbps)
  };
}

/**
 * protected 메서드 정의용 추상 클래스
 */
export abstract class IWebClientPerformanceTesterProtected {
  protected abstract checkSpecHardware(): WebClientPerformanceTestResult["hardware"];
  protected abstract checkSpecNetwork(): WebClientPerformanceTestResult["network"];
  protected abstract checkPerformanceHardware(): Promise<number>;
  protected abstract checkPerformanceNetwork(): Promise<number>;
}

/**
 * 벤치마크 작업을 위한 함수
 * @returns {Promise<number>} 비동기 벤치마크 테스트의 결과 값(예: 작업 소요 시간, Mbps 속도 등)
 */
export type BenchmarkTask = (option?: unknown) => Promise<number>;

/**
 * public 메서드 정의용 인터페이스
 */
export interface IWebClientPerformanceTester<
  T extends WebClientPerformanceTestResult = WebClientPerformanceTestResult
> {
  onBefore?: () => void;
  onComplete?: (result: T) => void;
  benchmarkFn: {
    cpu: BenchmarkTask;
    network: BenchmarkTask;
  };
  runTest: () => Promise<T>;
}

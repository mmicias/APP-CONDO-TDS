import { useEffect, useMemo, useState } from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun } from 'lucide-react';

type ForecastDay = {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
};

type WeatherState = {
  temperature: number;
  weatherCode: number;
  isDay: boolean;
  forecast: ForecastDay[];
};

const DEFAULT_LAT = -23.5425;
const DEFAULT_LON = -46.3108;
const DEFAULT_LABEL = 'Suzano/SP';

function parseNumberEnv(raw: string | undefined, fallback: number): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

const WEATHER_LAT = parseNumberEnv(import.meta.env.VITE_WEATHER_LAT as string | undefined, DEFAULT_LAT);
const WEATHER_LON = parseNumberEnv(import.meta.env.VITE_WEATHER_LON as string | undefined, DEFAULT_LON);
const WEATHER_LOCATION_LABEL =
  (import.meta.env.VITE_WEATHER_LOCATION_LABEL as string | undefined)?.trim() || DEFAULT_LABEL;

function getWeatherLabel(code: number): string {
  if (code === 0) return 'Céu limpo';
  if ([1, 2, 3].includes(code)) return 'Parcialmente nublado';
  if ([45, 48].includes(code)) return 'Neblina';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Garoa';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Chuva';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Neve';
  if ([95, 96, 99].includes(code)) return 'Tempestade';
  return 'Condição variável';
}

function WeatherIcon({ code, className }: { code: number; className?: string }) {
  if (code === 0) return <Sun className={className} size={18} />;
  if ([1, 2, 3].includes(code)) return <CloudSun className={className} size={18} />;
  if ([45, 48].includes(code)) return <CloudFog className={className} size={18} />;
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return <CloudRain className={className} size={18} />;
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return <CloudSnow className={className} size={18} />;
  if ([95, 96, 99].includes(code)) return <CloudLightning className={className} size={18} />;
  return <Cloud className={className} size={18} />;
}

function capitalizeText(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export const WeatherClockWidget = ({ className = '' }: { className?: string }) => {
  const [now, setNow] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [weather, setWeather] = useState<WeatherState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const loadWeather = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams({
          latitude: String(WEATHER_LAT),
          longitude: String(WEATHER_LON),
          current: 'temperature_2m,weather_code,is_day',
          daily: 'weather_code,temperature_2m_max,temperature_2m_min',
          timezone: 'auto',
          forecast_days: '4',
        });

        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Não foi possível consultar o clima.');
        }

        const data = await response.json();
        const dailyTime: string[] = Array.isArray(data?.daily?.time) ? data.daily.time : [];
        const dailyCode: number[] = Array.isArray(data?.daily?.weather_code) ? data.daily.weather_code : [];
        const dailyMax: number[] = Array.isArray(data?.daily?.temperature_2m_max)
          ? data.daily.temperature_2m_max
          : [];
        const dailyMin: number[] = Array.isArray(data?.daily?.temperature_2m_min)
          ? data.daily.temperature_2m_min
          : [];

        const forecast: ForecastDay[] = dailyTime.slice(1, 4).map((date, index) => ({
          date,
          weatherCode: Number(dailyCode[index + 1] ?? 0),
          tempMax: Number(dailyMax[index + 1] ?? 0),
          tempMin: Number(dailyMin[index + 1] ?? 0),
        }));

        setWeather({
          temperature: Number(data?.current?.temperature_2m ?? 0),
          weatherCode: Number(data?.current?.weather_code ?? 0),
          isDay: Number(data?.current?.is_day ?? 1) === 1,
          forecast,
        });
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setError('Clima indisponível no momento.');
      } finally {
        setLoading(false);
      }
    };

    void loadWeather();
    return () => controller.abort();
  }, []);

  const todayLabel = useMemo(() => {
    const text = now.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
    });
    return capitalizeText(text);
  }, [now]);

  const hourLabel = useMemo(
    () =>
      now.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    [now],
  );

  return (
    <section className={`rounded-3xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:p-5">
        <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wide text-slate-500">Agora no condomínio</p>
            <h3 className="text-lg md:text-xl font-black text-slate-800 mt-1">{todayLabel}</h3>
            <p className="mt-2 text-2xl font-black leading-tight tabular-nums text-slate-800 sm:text-3xl md:text-4xl">{hourLabel}</p>
            <p className="text-xs text-slate-500 mt-2">Local: {WEATHER_LOCATION_LABEL}</p>
          </div>

          <div className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 xl:min-w-[240px] xl:w-auto">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-black uppercase tracking-wide text-slate-500">Clima agora</p>
              {weather ? (
                <WeatherIcon code={weather.weatherCode} className={weather.isDay ? 'text-amber-500' : 'text-blue-500'} />
              ) : (
                <Cloud size={18} className="text-slate-400" />
              )}
            </div>

            {loading ? (
              <p className="text-sm text-slate-500 mt-2">Carregando previsão...</p>
            ) : error ? (
              <p className="text-sm text-slate-500 mt-2">{error}</p>
            ) : weather ? (
              <div className="mt-1">
                <p className="text-2xl font-black leading-tight text-slate-800 sm:text-3xl">{Math.round(weather.temperature)}°C</p>
                <p className="text-xs text-slate-500">{getWeatherLabel(weather.weatherCode)}</p>
              </div>
            ) : null}
          </div>
        </div>

        {!loading && !error && weather && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {weather.forecast.map((day) => {
              const dayLabel = new Date(`${day.date}T12:00:00`).toLocaleDateString('pt-BR', {
                weekday: 'short',
              });

              return (
                <div key={day.date} className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
                  <p className="text-[10px] font-black uppercase text-slate-500">{dayLabel.replace('.', '')}</p>
                  <div className="flex justify-center mt-1">
                    <WeatherIcon code={day.weatherCode} className="text-blue-600" />
                  </div>
                  <p className="text-[11px] font-bold text-slate-700 mt-1">
                    {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

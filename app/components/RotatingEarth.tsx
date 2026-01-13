"use client"

import { useEffect, useRef, useState } from "react"
import * as d3 from "d3"

interface RotatingEarthProps {
    width?: number
    height?: number
    className?: string
}

export default function RotatingEarth({ width = 800, height = 600, className = "" }: RotatingEarthProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)


    const markers = [
        { name: "India", lat: 23.0225, lng: 72.5714 },
        { name: "UK", lng: -0.1276, lat: 51.5074 },
        { name: "Australia", lng: 151.2093, lat: -33.8688 },
        { name: "Dubai", lng: 55.2708, lat: 25.2048 },
    ]

    useEffect(() => {
        if (!canvasRef.current) return

        const canvas = canvasRef.current
        const context = canvas.getContext("2d")
        if (!context) return

        // Set up responsive dimensions
        const containerWidth = Math.min(width, window.innerWidth - 40)
        const containerHeight = Math.min(height, window.innerHeight - 100)
        const radius = Math.min(containerWidth, containerHeight) / 2.5

        const dpr = window.devicePixelRatio || 1
        canvas.width = containerWidth * dpr
        canvas.height = containerHeight * dpr
        canvas.style.width = `${containerWidth}px`
        canvas.style.height = `${containerHeight}px`
        context.scale(dpr, dpr)

        // Create projection and path generator for Canvas
        const projection = d3
            .geoOrthographic()
            .scale(radius)
            .translate([containerWidth / 2, containerHeight / 2])
            .clipAngle(90)

        const path = d3.geoPath().projection(projection).context(context)

        const pointInPolygon = (point: [number, number], polygon: number[][]): boolean => {
            const [x, y] = point
            let inside = false

            for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
                const [xi, yi] = polygon[i]
                const [xj, yj] = polygon[j]

                if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
                    inside = !inside
                }
            }

            return inside
        }

        const pointInFeature = (point: [number, number], feature: any): boolean => {
            const geometry = feature.geometry

            if (geometry.type === "Polygon") {
                const coordinates = geometry.coordinates
                // Check if point is in outer ring
                if (!pointInPolygon(point, coordinates[0])) {
                    return false
                }
                // Check if point is in any hole (inner rings)
                for (let i = 1; i < coordinates.length; i++) {
                    if (pointInPolygon(point, coordinates[i])) {
                        return false // Point is in a hole
                    }
                }
                return true
            } else if (geometry.type === "MultiPolygon") {
                // Check each polygon in the MultiPolygon
                for (const polygon of geometry.coordinates) {
                    // Check if point is in outer ring
                    if (pointInPolygon(point, polygon[0])) {
                        // Check if point is in any hole
                        let inHole = false
                        for (let i = 1; i < polygon.length; i++) {
                            if (pointInPolygon(point, polygon[i])) {
                                inHole = true
                                break
                            }
                        }
                        if (!inHole) {
                            return true
                        }
                    }
                }
                return false
            }

            return false
        }

        const generateDotsInPolygon = (feature: any, dotSpacing = 16) => {
            const dots: [number, number][] = []
            const bounds = d3.geoBounds(feature)
            const [[minLng, minLat], [maxLng, maxLat]] = bounds

            const stepSize = dotSpacing * 0.08
            let pointsGenerated = 0

            for (let lng = minLng; lng <= maxLng; lng += stepSize) {
                for (let lat = minLat; lat <= maxLat; lat += stepSize) {
                    const point: [number, number] = [lng, lat]
                    if (pointInFeature(point, feature)) {
                        dots.push(point)
                        pointsGenerated++
                    }
                }
            }

            console.log(
                `[v0] Generated ${pointsGenerated} points for land feature:`,
                feature.properties?.featurecla || "Land",
            )
            return dots
        }

        interface DotData {
            lng: number
            lat: number
            visible: boolean
        }

        const allDots: DotData[] = []
        let landFeatures: any

        const render = () => {
            // Clear canvas
            context.clearRect(0, 0, containerWidth, containerHeight)

            const currentScale = projection.scale()
            const scaleFactor = currentScale / radius

            // Draw ocean (globe background)
            context.beginPath()
            context.arc(containerWidth / 2, containerHeight / 2, currentScale, 0, 2 * Math.PI)
            context.fillStyle = "#000000"
            context.fill()
            context.strokeStyle = "#ffffff"
            context.lineWidth = 2 * scaleFactor
            context.stroke()

            if (landFeatures) {
                // Draw graticule
                const graticule = d3.geoGraticule()
                context.beginPath()
                path(graticule())
                context.strokeStyle = "#ffffff"
                context.lineWidth = 1 * scaleFactor
                context.globalAlpha = 0.25
                context.stroke()
                context.globalAlpha = 1

                // Draw land outlines
                context.beginPath()
                landFeatures.features.forEach((feature: any) => {
                    path(feature)
                })
                context.strokeStyle = "#ffffff"
                context.lineWidth = 1 * scaleFactor
                context.stroke()

                // Draw halftone dots
                allDots.forEach((dot) => {
                    const projected = projection([dot.lng, dot.lat])
                    if (
                        projected &&
                        projected[0] >= 0 &&
                        projected[0] <= containerWidth &&
                        projected[1] >= 0 &&
                        projected[1] <= containerHeight
                    ) {
                        context.beginPath()
                        context.arc(projected[0], projected[1], 1.2 * scaleFactor, 0, 2 * Math.PI)
                        context.fillStyle = "#999999"
                        context.fill()
                    }
                })

                // Draw Markers
                markers.forEach(marker => {
                    const projected = projection([marker.lng, marker.lat])

                    if (projected) {
                        const [x, y] = projected

                        // Check if within viewable container area
                        if (x >= 0 && x <= containerWidth && y >= 0 && y <= containerHeight) {
                            // Draw glow
                            context.beginPath()
                            context.arc(x, y, 10 * scaleFactor, 0, 2 * Math.PI)
                            context.fillStyle = "rgba(255, 60, 60, 0.25)"
                            context.fill()

                            // Draw point
                            context.beginPath()
                            context.arc(x, y, 4 * scaleFactor, 0, 2 * Math.PI)
                            context.fillStyle = "#ff3c3c"
                            context.fill()
                            context.strokeStyle = "#ffffff"
                            context.lineWidth = 1 * scaleFactor
                            context.stroke()

                            // Draw label with shadow for contrast
                            const label = marker.name
                            context.font = `bold ${Math.max(12, 14 * scaleFactor)}px Inter, sans-serif`

                            context.save()
                            context.shadowBlur = 4
                            context.shadowColor = "rgba(0,0,0,0.9)"
                            context.fillStyle = "#ffffff"
                            context.textAlign = "center"
                            context.fillText(label, x, y - 10 * scaleFactor - 4)
                            context.restore()
                        }
                    }
                })
            }
        }

        const loadWorldData = async () => {
            try {
                setIsLoading(true)

                const response = await fetch(
                    "/ne_110m_land.json",
                )
                if (!response.ok) throw new Error("Failed to load land data")

                landFeatures = await response.json()

                // Generate dots for all land features
                let totalDots = 0
                landFeatures.features.forEach((feature: any) => {
                    const dots = generateDotsInPolygon(feature, 16)
                    dots.forEach(([lng, lat]) => {
                        allDots.push({ lng, lat, visible: true })
                        totalDots++
                    })
                })

                console.log(`[v0] Total dots generated: ${totalDots} across ${landFeatures.features.length} land features`)


                render()
                setIsLoading(false)
            } catch (err) {
                setError("Failed to load land map data")
                setIsLoading(false)
            }
        }

        // Set up rotation and interaction
        const rotation = [0, 0]
        let autoRotate = true
        const rotationSpeed = 0.5
        let transitionInProgress = false

        const rotate = () => {
            if (autoRotate && !transitionInProgress) {
                rotation[0] += rotationSpeed
                projection.rotate(rotation as [number, number])
                render()
            }
        }

        // Auto-rotation timer
        const rotationTimer = d3.timer(rotate)

        // Function to fly to a specific coordinate
        const flyTo = (targetLng: number, targetLat: number) => {
            autoRotate = false
            transitionInProgress = true

            const startRotation = projection.rotate()
            const interpolator = d3.interpolate(startRotation, [-targetLng, -targetLat])

            d3.transition()
                .duration(2000)
                .ease(d3.easeCubicInOut)
                .tween("rotate", () => {
                    return (t: number) => {
                        const nextRotation = interpolator(t)
                        rotation[0] = nextRotation[0]
                        rotation[1] = nextRotation[1]
                        projection.rotate(rotation as [number, number])
                        render()
                    }
                })
                .on("end", () => {
                    transitionInProgress = false
                    autoRotate = true
                })
        }

            // Expose flyTo to window if needed or just handle via event
            ; (window as any).flyToLocation = (name: string) => {
                const marker = markers.find(m => m.name === name)
                if (marker) flyTo(marker.lng, marker.lat)
            }

        const handleDrag = (dx: number, dy: number, startRotation: number[]) => {
            const sensitivity = 0.5
            rotation[0] = startRotation[0] + dx * sensitivity
            rotation[1] = startRotation[1] - dy * sensitivity
            rotation[1] = Math.max(-90, Math.min(90, rotation[1]))

            projection.rotate(rotation as [number, number])
            render()
        }

        const handleMouseDown = (event: MouseEvent) => {
            if (transitionInProgress) return
            autoRotate = false
            const startX = event.clientX
            const startY = event.clientY
            const startRotation = [...rotation]

            const onMouseMove = (moveEvent: MouseEvent) => {
                handleDrag(moveEvent.clientX - startX, moveEvent.clientY - startY, startRotation)
            }

            const onMouseUp = () => {
                document.removeEventListener("mousemove", onMouseMove)
                document.removeEventListener("mouseup", onMouseUp)

                setTimeout(() => {
                    if (!transitionInProgress) {
                        autoRotate = true
                    }
                }, 10)
            }

            document.addEventListener("mousemove", onMouseMove)
            document.addEventListener("mouseup", onMouseUp)
        }

        const handleTouchStart = (event: TouchEvent) => {
            if (transitionInProgress || event.touches.length === 0) return
            autoRotate = false
            const touch = event.touches[0]
            const startX = touch.clientX
            const startY = touch.clientY
            const startRotation = [...rotation]

            const onTouchMove = (moveEvent: TouchEvent) => {
                if (moveEvent.touches.length === 0) return
                const moveTouch = moveEvent.touches[0]
                handleDrag(moveTouch.clientX - startX, moveTouch.clientY - startY, startRotation)
            }

            const onTouchEnd = () => {
                document.removeEventListener("touchmove", onTouchMove)
                document.removeEventListener("touchend", onTouchEnd)

                setTimeout(() => {
                    if (!transitionInProgress) {
                        autoRotate = true
                    }
                }, 10)
            }

            document.addEventListener("touchmove", onTouchMove, { passive: false })
            document.addEventListener("touchend", onTouchEnd)
        }


        canvas.addEventListener("mousedown", handleMouseDown)
        canvas.addEventListener("touchstart", handleTouchStart, { passive: false })

        // Load the world data
        loadWorldData()

        // Cleanup
        return () => {
            rotationTimer.stop()
            canvas.removeEventListener("mousedown", handleMouseDown)
            canvas.removeEventListener("touchstart", handleTouchStart)
            delete (window as any).flyToLocation
        }
    }, [width, height])

    if (error) {
        return (
            <div className={`dark flex items-center justify-center bg-card rounded-2xl p-8 ${className}`}>
                <div className="text-center">
                    <p className="dark text-destructive font-semibold mb-2">Error loading Earth visualization</p>
                    <p className="dark text-muted-foreground text-sm">{error}</p>
                </div>
            </div>
        )
    }

    return (
        <div className={`relative ${className} group cursor-grab active:cursor-grabbing`}>
            <canvas
                ref={canvasRef}
                className="w-full h-auto rounded-2xl dark pointer-events-auto"
                style={{ maxWidth: "100%", height: "auto" }}
            />

            {/* <div className="absolute bottom-4 left-4 right-4  flex-wrap gap-2 justify-center md:justify-start pointer-events-auto hidden md:flex">
                <div className="flex gap-4 items-center text-[10px] text-muted-foreground px-3 py-1.5 rounded-full dark bg-black/60 backdrop-blur-md border border-white/5 overflow-x-auto max-w-full no-scrollbar">
                    <span className="shrink-0 opacity-60 uppercase tracking-widest font-semibold">Explore</span>
                    <div className="flex gap-4 border-l border-white/10 pl-4 items-center">
                        {markers.map((marker: any) => (
                            <button
                                key={marker.name}
                                onClick={() => (window as any).flyToLocation?.(marker.name)}
                                className="text-white/70 hover:text-white transition-colors flex items-center gap-1.5 font-medium whitespace-nowrap"
                            >
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></span>
                                {marker.name}
                            </button>
                        ))}
                    </div>
                </div>
            </div> */}
           
        </div>
    )
}



